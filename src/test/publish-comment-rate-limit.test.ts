import { beforeEach, describe, expect, it, vi } from "vitest";
import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";
import { courseComments, signInAttempts } from "../../drizzle/schema";

const WINDOW_MS = 15 * 60 * 1000;
const GLOBAL_WINDOW_MS = 60 * 60 * 1000;
const RATE_LIMIT_ERROR = "Has enviado demasiados comentarios. Intenta de nuevo en unos minutos.";

interface AttemptRow {
  attempts: number;
  windowStartMs: number;
}

const state = vi.hoisted(() => ({
  nowMs: Date.parse("2026-06-01T12:00:00.000Z"),
  headers: {} as Record<string, string | undefined>,
  attemptsByKey: new Map<string, AttemptRow>(),
  insertedComments: [] as Array<Record<string, unknown>>,
  capturedUpserts: [] as Array<{
    values: Record<string, unknown>;
    conflict: { target: unknown; set: Record<string, unknown> };
    returning: Record<string, unknown>;
  }>,
  barrierTarget: 0,
  barrierCount: 0,
  barrierWaiters: [] as Array<() => void>,
}));

async function waitAtBarrier(): Promise<void> {
  if (state.barrierTarget <= 1) return;
  state.barrierCount += 1;
  if (state.barrierCount >= state.barrierTarget) {
    const waiters = state.barrierWaiters.splice(0);
    // All N requests are now in-flight at the rate-limit upsert simultaneously.
    // Release waiters one tick apart to model PostgreSQL row-lock serialization
    // and avoid Vitest's concurrent dynamic-import mocker re-entrancy bug on
    // subsequent `await import("@/db")` calls.
    void (async () => {
      for (const resolve of waiters) {
        await new Promise((r) => setTimeout(r, 0));
        resolve();
      }
    })();
    return;
  }
  await new Promise<void>((resolve) => {
    state.barrierWaiters.push(resolve);
  });
}

const mockDb = vi.hoisted(() => ({
  select: vi.fn(() => {
    throw new Error("publishComment must not use non-atomic SELECT for rate limiting");
  }),
  update: vi.fn(() => {
    throw new Error("publishComment must not use non-atomic UPDATE for rate limiting");
  }),
  insert: vi.fn((table: unknown) => {
    if (table === signInAttempts) {
      return {
        values: (values: Record<string, unknown>) => ({
          onConflictDoUpdate: (conflict: { target: unknown; set: Record<string, unknown> }) => ({
            returning: async (returning: Record<string, unknown>) => {
              state.capturedUpserts.push({ values, conflict, returning });
              const key = String(values["key"]);
              // Synchronize concurrent callers on the per-IP bucket so all in-flight requests contend together
              if (key.startsWith("comment:")) {
                await waitAtBarrier();
              }
              // Atomic PostgreSQL INSERT ... ON CONFLICT (key) DO UPDATE ... RETURNING attempts
              const windowMs = key === "comment-global" ? GLOBAL_WINDOW_MS : WINDOW_MS;
              const existing = state.attemptsByKey.get(key);
              const next: AttemptRow =
                !existing || existing.windowStartMs < state.nowMs - windowMs
                  ? { attempts: 1, windowStartMs: state.nowMs }
                  : { attempts: existing.attempts + 1, windowStartMs: existing.windowStartMs };
              state.attemptsByKey.set(key, next);
              return [{ attempts: next.attempts }];
            },
          }),
        }),
      };
    }
    if (table === courseComments) {
      return {
        values: async (row: Record<string, unknown>) => {
          state.insertedComments.push(row);
          return [];
        },
      };
    }
    throw new Error("Unexpected table insert in test");
  }),
}));

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validator: { parse: (input: unknown) => unknown } | undefined;
    const builder = {
      inputValidator: (input: typeof validator) => {
        validator = input;
        return builder;
      },
      handler: (handler: (arg: { data: unknown }) => unknown) => (arg: { data: unknown }) =>
        handler({ data: validator ? validator.parse(arg.data) : arg.data }),
    };
    return builder;
  },
}));

vi.mock("@tanstack/react-start/server", () => ({
  getRequestHeader: (name: string) => state.headers[name.toLowerCase()],
}));

vi.mock("@/db", () => ({ db: mockDb }));

import { publishComment } from "@/lib/catalog.functions";

function makeComment(index: number) {
  return {
    data: {
      courseId: "course-1",
      author: `Visitante ${index}`,
      anonymous: false,
      comment: `Muy buen curso, comentario #${index}`,
    },
  };
}

/**
 * Launches N concurrent publishComment requests, yielding a macrotask between
 * invocations so Vitest's dynamic-import mocker resolves `@/db` cleanly for
 * every call while the mock barrier holds all N requests in-flight together.
 */
async function runConcurrentComments(count: number) {
  state.barrierTarget = count;
  state.barrierCount = 0;
  state.barrierWaiters = [];

  const promises: Array<Promise<PromiseSettledResult<{ ok: boolean }>>> = [];
  for (let i = 0; i < count; i += 1) {
    promises.push(
      publishComment(makeComment(i)).then(
        (value) => ({ status: "fulfilled" as const, value }),
        (reason: unknown) => ({ status: "rejected" as const, reason }),
      ),
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  return Promise.all(promises);
}

describe("publishComment atomic per-IP rate limiting", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.nowMs = Date.parse("2026-06-01T12:00:00.000Z");
    state.headers = { "x-nf-client-connection-ip": "203.0.113.42" };
    state.attemptsByKey.clear();
    state.insertedComments = [];
    state.capturedUpserts = [];
    state.barrierTarget = 0;
    state.barrierCount = 0;
    state.barrierWaiters = [];
  });

  it("uses atomic INSERT ... ON CONFLICT DO UPDATE ... RETURNING queries with PostgreSQL now()", async () => {
    const result = await publishComment(makeComment(1));
    expect(result).toEqual({ ok: true });
    expect(mockDb.select).not.toHaveBeenCalled();
    expect(mockDb.update).not.toHaveBeenCalled();
    expect(state.capturedUpserts).toHaveLength(2);

    const dialect = new PgDialect();
    const [perIpUpsert, globalUpsert] = state.capturedUpserts;

    expect(perIpUpsert!.values["key"]).toBe("comment:203.0.113.42");
    expect(perIpUpsert!.values["attempts"]).toBe(1);
    expect(dialect.sqlToQuery(perIpUpsert!.values["window_start"] as SQL).sql).toBe("now()");
    expect(perIpUpsert!.conflict.target).toBe(signInAttempts.key);
    expect(perIpUpsert!.returning).toEqual({ attempts: signInAttempts.attempts });

    const perIpAttemptsQuery = dialect.sqlToQuery(perIpUpsert!.conflict.set["attempts"] as SQL);
    const perIpWindowStartQuery = dialect.sqlToQuery(
      perIpUpsert!.conflict.set["window_start"] as SQL,
    );
    expect(perIpAttemptsQuery.sql).toContain(
      `"sign_in_attempts"."window_start" < now() - ($1 * interval '1 second')`,
    );
    expect(perIpAttemptsQuery.params).toEqual([900]);
    expect(perIpAttemptsQuery.sql).toContain(`THEN 1 ELSE "sign_in_attempts"."attempts" + 1 END`);
    expect(perIpWindowStartQuery.sql).toContain(
      `"sign_in_attempts"."window_start" < now() - ($1 * interval '1 second')`,
    );
    expect(perIpWindowStartQuery.params).toEqual([900]);
    expect(perIpWindowStartQuery.sql).toContain(
      `THEN now() ELSE "sign_in_attempts"."window_start" END`,
    );

    expect(globalUpsert!.values["key"]).toBe("comment-global");
    expect(globalUpsert!.values["attempts"]).toBe(1);
    expect(dialect.sqlToQuery(globalUpsert!.values["window_start"] as SQL).sql).toBe("now()");
    expect(globalUpsert!.conflict.target).toBe(signInAttempts.key);
    expect(globalUpsert!.returning).toEqual({ attempts: signInAttempts.attempts });
    expect(dialect.sqlToQuery(globalUpsert!.conflict.set["attempts"] as SQL).params).toEqual([
      3600,
    ]);
  });

  it("allows at most 5 of 12 concurrent requests from the same IP and rejects the rest", async () => {
    const results = await runConcurrentComments(12);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");

    expect(fulfilled).toHaveLength(5);
    expect(rejected).toHaveLength(7);
    for (const item of rejected) {
      expect((item as PromiseRejectedResult).reason).toBeInstanceOf(Error);
      expect(((item as PromiseRejectedResult).reason as Error).message).toBe(RATE_LIMIT_ERROR);
    }
    expect(state.insertedComments).toHaveLength(5);
    expect(mockDb.select).not.toHaveBeenCalled();
    expect(mockDb.update).not.toHaveBeenCalled();
  });

  it("resets the window atomically after 15 minutes even under a concurrent burst", async () => {
    const firstBurst = await runConcurrentComments(10);
    expect(firstBurst.filter((r) => r.status === "fulfilled")).toHaveLength(5);
    expect(firstBurst.filter((r) => r.status === "rejected")).toHaveLength(5);

    // Advance PostgreSQL clock past the 15-minute window
    state.nowMs += WINDOW_MS + 1000;

    const secondBurst = await runConcurrentComments(10);
    expect(secondBurst.filter((r) => r.status === "fulfilled")).toHaveLength(5);
    expect(secondBurst.filter((r) => r.status === "rejected")).toHaveLength(5);
    expect(state.insertedComments).toHaveLength(10);
  });

  it("isolates rate limits across distinct IP addresses", async () => {
    const firstIpResults = await runConcurrentComments(6);
    expect(firstIpResults.filter((r) => r.status === "fulfilled")).toHaveLength(5);
    expect(firstIpResults.filter((r) => r.status === "rejected")).toHaveLength(1);

    state.headers = { "x-nf-client-connection-ip": "198.51.100.7" };
    state.barrierTarget = 0;
    const secondIpResult = await publishComment(makeComment(99));
    expect(secondIpResult).toEqual({ ok: true });
    expect(state.insertedComments).toHaveLength(6);
  });

  it("preserves profanity rejection without consuming a rate-limit attempt", async () => {
    await expect(
      publishComment({
        data: {
          courseId: "course-1",
          author: "Visitante",
          anonymous: false,
          comment: "Esto es una mierda total",
        },
      }),
    ).rejects.toThrow("lenguaje inapropiado");
    expect(mockDb.insert).not.toHaveBeenCalled();
  });
});
