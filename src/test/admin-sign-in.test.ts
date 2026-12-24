import { beforeEach, describe, expect, it, vi } from "vitest";
import { PgDialect } from "drizzle-orm/pg-core";
import type { SQL } from "drizzle-orm";
import { signInAttempts } from "../../drizzle/schema";

type AttemptRow = {
  attempts: number;
  windowStartMs: number;
};

const dialect = new PgDialect();

function parseIntervalMs(interval: string): number {
  const match = /^(\d+)\s+minutes?$/i.exec(interval.trim());
  if (!match) throw new Error(`Unsupported interval in test: ${interval}`);
  return Number(match[1]) * 60 * 1000;
}

const state = vi.hoisted(() => ({
  nowMs: Date.UTC(2026, 0, 1, 12, 0, 0),
  clientIp: "203.0.113.10" as string | undefined,
  expectedHash: Buffer.from("0123456789abcdef", "hex") as Buffer | null,
  validPassword: "correct-horse-battery-staple",
  rows: new Map<string, AttemptRow>(),
  deletedKeys: [] as string[],
  capturedUpserts: [] as Array<{
    key: string;
    attemptsSql: string;
    attemptsParams: unknown[];
    windowStartSql: string;
    windowStartParams: unknown[];
    insertWindowStartSql: string;
  }>,
  barrierTarget: 0,
  barrierArrived: 0,
  barrierRelease: null as (() => void) | null,
  barrierPromise: null as Promise<void> | null,
}));

const sessionUpdate = vi.hoisted(() => vi.fn(async () => {}));
const passwordMatchesMock = vi.hoisted(() =>
  vi.fn((password: string) => password === state.validPassword),
);
const dbSelectMock = vi.hoisted(() => vi.fn());
const dbUpdateMock = vi.hoisted(() => vi.fn());

const dbMock = vi.hoisted(() => ({
  select: dbSelectMock,
  update: dbUpdateMock,
  insert: vi.fn((_table: unknown) => ({
    values: (values: { key: string; attempts: number; window_start: SQL }) => ({
      onConflictDoUpdate: (config: {
        target: unknown;
        set: { attempts: SQL; window_start: SQL };
      }) => ({
        returning: async (_selection: unknown) => {
          const attemptsCompiled = dialect.sqlToQuery(config.set.attempts);
          const windowStartCompiled = dialect.sqlToQuery(config.set.window_start);
          const insertWindowStartCompiled = dialect.sqlToQuery(values.window_start);

          state.capturedUpserts.push({
            key: values.key,
            attemptsSql: attemptsCompiled.sql,
            attemptsParams: attemptsCompiled.params,
            windowStartSql: windowStartCompiled.sql,
            windowStartParams: windowStartCompiled.params,
            insertWindowStartSql: insertWindowStartCompiled.sql,
          });

          if (state.barrierTarget > 0 && values.key.startsWith("admin:")) {
            state.barrierArrived += 1;
            if (state.barrierArrived >= state.barrierTarget) {
              state.barrierRelease?.();
            }
            await state.barrierPromise;
          }

          // Atomic PostgreSQL INSERT ... ON CONFLICT (key) DO UPDATE ... RETURNING
          const windowParam = attemptsCompiled.params[0];
          const windowMs = parseIntervalMs(String(windowParam));
          const existing = state.rows.get(values.key);
          let next: AttemptRow;
          if (!existing || existing.windowStartMs < state.nowMs - windowMs) {
            next = { attempts: 1, windowStartMs: state.nowMs };
          } else {
            next = { attempts: existing.attempts + 1, windowStartMs: existing.windowStartMs };
          }
          state.rows.set(values.key, next);
          return [{ attempts: next.attempts }];
        },
      }),
    }),
  })),
  delete: vi.fn((_table: unknown) => ({
    where: async (condition: SQL) => {
      const compiled = dialect.sqlToQuery(condition);
      for (const param of compiled.params) {
        if (typeof param === "string") {
          state.rows.delete(param);
          state.deletedKeys.push(param);
        }
      }
    },
  })),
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
  getRequestHeader: (name: string) => (name === "cf-connecting-ip" ? state.clientIp : undefined),
}));

vi.mock("@/db", () => ({ db: dbMock }));

vi.mock("@/lib/admin.server", () => ({
  expectedPasswordHash: () => state.expectedHash,
  passwordMatches: (password: string) => passwordMatchesMock(password),
  adminSession: async () => ({ update: sessionUpdate }),
}));

import { signInAdmin } from "@/lib/admin.functions";

beforeEach(() => {
  vi.clearAllMocks();
  state.nowMs = Date.UTC(2026, 0, 1, 12, 0, 0);
  state.clientIp = "203.0.113.10";
  state.expectedHash = Buffer.from("0123456789abcdef", "hex");
  state.rows.clear();
  state.deletedKeys = [];
  state.capturedUpserts = [];
  state.barrierTarget = 0;
  state.barrierArrived = 0;
  state.barrierRelease = null;
  state.barrierPromise = null;
});

describe("signInAdmin atomic rate limiting", () => {
  it("uses a single atomic INSERT ... ON CONFLICT DO UPDATE ... RETURNING statement without separate SELECT or UPDATE", async () => {
    const result = await signInAdmin({ data: { password: "wrong-password" } });
    expect(result).toEqual({ ok: false, reason: "password" });
    expect(dbSelectMock).not.toHaveBeenCalled();
    expect(dbUpdateMock).not.toHaveBeenCalled();
    expect(dbMock.insert).toHaveBeenCalledTimes(2);
    expect(dbMock.insert).toHaveBeenCalledWith(signInAttempts);

    expect(state.capturedUpserts).toHaveLength(2);
    const [perIp, global] = state.capturedUpserts;
    expect(perIp?.key).toBe("admin:203.0.113.10");
    expect(perIp?.insertWindowStartSql).toBe("now()");
    expect(perIp?.attemptsSql).toContain(
      'CASE WHEN "sign_in_attempts"."window_start" < now() - ($1::interval) THEN 1 ELSE "sign_in_attempts"."attempts" + 1 END',
    );
    expect(perIp?.attemptsParams).toEqual(["15 minutes"]);
    expect(perIp?.windowStartSql).toContain(
      'CASE WHEN "sign_in_attempts"."window_start" < now() - ($1::interval) THEN now() ELSE "sign_in_attempts"."window_start" END',
    );
    expect(perIp?.windowStartParams).toEqual(["15 minutes"]);

    expect(global?.key).toBe("admin-global");
    expect(global?.attemptsParams).toEqual(["60 minutes"]);
    expect(global?.windowStartParams).toEqual(["60 minutes"]);
  });

  it("blocks the 6th sequential attempt per IP without calling passwordMatches or consuming global quota", async () => {
    for (let i = 0; i < 5; i += 1) {
      const res = await signInAdmin({ data: { password: `wrong-${i}` } });
      expect(res).toEqual({ ok: false, reason: "password" });
    }
    expect(passwordMatchesMock).toHaveBeenCalledTimes(5);
    expect(state.rows.get("admin-global")?.attempts).toBe(5);

    const sixth = await signInAdmin({ data: { password: "wrong-6" } });
    expect(sixth).toEqual({ ok: false, reason: "attempts" });
    expect(passwordMatchesMock).toHaveBeenCalledTimes(5);
    expect(state.rows.get("admin-global")?.attempts).toBe(5);
  });

  it("enforces the global limit of 50 attempts across distinct IPs", async () => {
    for (let i = 0; i < 50; i += 1) {
      state.clientIp = `198.51.100.${i + 1}`;
      const res = await signInAdmin({ data: { password: `wrong-${i}` } });
      expect(res).toEqual({ ok: false, reason: "password" });
    }
    expect(passwordMatchesMock).toHaveBeenCalledTimes(50);

    state.clientIp = "198.51.100.200";
    const blocked = await signInAdmin({ data: { password: "wrong-51" } });
    expect(blocked).toEqual({ ok: false, reason: "attempts" });
    expect(passwordMatchesMock).toHaveBeenCalledTimes(50);
  });

  it("resets the attempt counter and window_start once the rate-limit window expires", async () => {
    for (let i = 0; i < 5; i += 1) {
      await signInAdmin({ data: { password: `wrong-${i}` } });
    }
    expect(await signInAdmin({ data: { password: "wrong-6" } })).toEqual({
      ok: false,
      reason: "attempts",
    });

    // Advance past the 15-minute per-IP window
    state.nowMs += 15 * 60 * 1000 + 1;
    const afterWindow = await signInAdmin({ data: { password: "wrong-after-reset" } });
    expect(afterWindow).toEqual({ ok: false, reason: "password" });
    expect(state.rows.get("admin:203.0.113.10")).toEqual({
      attempts: 1,
      windowStartMs: state.nowMs,
    });
  });

  it("allows at most 5 of 15 concurrent requests from the same IP to reach passwordMatches", async () => {
    state.barrierTarget = 15;
    state.barrierPromise = new Promise<void>((resolve) => {
      state.barrierRelease = resolve;
    });

    const pending: Array<Promise<{ ok: boolean; reason: string }>> = [];
    for (let i = 0; i < 15; i += 1) {
      pending.push(signInAdmin({ data: { password: `inert-test-candidate-${i + 1}` } }));
      // Yield a tick so Vitest resolves dynamic import mocks before launching the next request,
      // while the DB barrier holds all 15 requests concurrently in-flight at the rate-limit query.
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
    const results = await Promise.all(pending);

    const passwordResponses = results.filter((r) => !r.ok && r.reason === "password");
    const attemptResponses = results.filter((r) => !r.ok && r.reason === "attempts");

    expect(passwordResponses).toHaveLength(5);
    expect(attemptResponses).toHaveLength(10);
    expect(passwordMatchesMock).toHaveBeenCalledTimes(5);
    expect(state.rows.get("admin-global")?.attempts).toBe(5);
  });

  it("clears both per-IP and global rate-limit keys and updates session on valid sign-in", async () => {
    await signInAdmin({ data: { password: "wrong-first" } });
    expect(state.rows.has("admin:203.0.113.10")).toBe(true);
    expect(state.rows.has("admin-global")).toBe(true);

    const result = await signInAdmin({ data: { password: state.validPassword } });
    expect(result).toEqual({ ok: true, reason: "" });
    expect(sessionUpdate).toHaveBeenCalledWith({
      passwordHash: state.expectedHash?.toString("hex"),
    });
    expect(state.deletedKeys).toEqual(["admin:203.0.113.10", "admin-global"]);
    expect(state.rows.size).toBe(0);
  });

  it("returns setup error when ADMIN_PASSWORD is not configured", async () => {
    state.expectedHash = null;
    const result = await signInAdmin({ data: { password: "any-password" } });
    expect(result).toEqual({ ok: false, reason: "setup" });
    expect(passwordMatchesMock).not.toHaveBeenCalled();
  });
});
