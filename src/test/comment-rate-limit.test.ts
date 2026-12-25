import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { courseComments, signInAttempts } from "../../drizzle/schema";
import { UNKNOWN_CLIENT_IP, normalizeValidIp, resolveClientIp } from "@/lib/client-ip.server";
import {
  COMMENT_GLOBAL_KEY,
  COMMENT_GLOBAL_LIMIT,
  COMMENT_PER_IP_LIMIT,
  COMMENT_RATE_LIMIT_ERROR,
  buildAtomicRateLimitQuery,
  enforceCommentRateLimit,
  type RateLimitDb,
} from "@/lib/rate-limit.server";

type BucketRow = {
  key: string;
  attempts: number;
  windowStart: Date;
};

type SimulatedRequest = {
  socketAddress?: string;
  headers: Record<string, string>;
};

const testState = vi.hoisted(() => ({
  request: {
    socketAddress: "127.0.0.1",
    headers: {} as Record<string, string>,
  } as SimulatedRequest,
  buckets: new Map<string, BucketRow>(),
  comments: [] as Array<{ course_id: string; author: string; comment: string }>,
  now: new Date("2026-01-01T00:00:00.000Z"),
}));

function createMockDb(): RateLimitDb & {
  insert: (table: unknown) => unknown;
} {
  return {
    insert(table: unknown) {
      if (table === courseComments) {
        return {
          values: async (row: { course_id: string; author: string; comment: string }) => {
            testState.comments.push(row);
            return [];
          },
        };
      }
      if (table === signInAttempts) {
        return {
          values: (row: { key: string; attempts: number; window_start: Date }) => ({
            onConflictDoUpdate: () => ({
              returning: async () => {
                const limit =
                  row.key === COMMENT_GLOBAL_KEY ? COMMENT_GLOBAL_LIMIT : COMMENT_PER_IP_LIMIT;
                const windowMs = row.key === COMMENT_GLOBAL_KEY ? 60 * 60 * 1000 : 15 * 60 * 1000;
                const now = testState.now;
                const existing = testState.buckets.get(row.key);
                if (!existing || now.getTime() - existing.windowStart.getTime() > windowMs) {
                  testState.buckets.set(row.key, {
                    key: row.key,
                    attempts: 1,
                    windowStart: now,
                  });
                  return [{ attempts: 1 }];
                }
                if (existing.attempts < limit) {
                  existing.attempts += 1;
                  return [{ attempts: existing.attempts }];
                }
                return [];
              },
            }),
          }),
        };
      }
      throw new Error("Unexpected table");
    },
  } as unknown as RateLimitDb & { insert: (table: unknown) => unknown };
}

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
  getRequest: () => ({
    runtime: testState.request.socketAddress
      ? { node: { req: { socket: { remoteAddress: testState.request.socketAddress } } } }
      : undefined,
  }),
  getRequestIP: () => testState.request.socketAddress,
  getRequestHeaders: () => new Headers(testState.request.headers),
}));

vi.mock("@/db", () => ({
  db: createMockDb(),
}));

import { publishComment } from "@/lib/catalog.functions";

function headerGetter(headers: Record<string, string>) {
  const normalized = new Headers(headers);
  return (name: string) => normalized.get(name);
}

async function postComment(
  comment: string,
  headers: Record<string, string> = {},
  socketAddress = "127.0.0.1",
): Promise<{ ok: boolean; error?: string }> {
  testState.request = { socketAddress, headers };
  try {
    const res = await publishComment({
      data: {
        courseId: "course-1",
        author: "Visitante",
        anonymous: false,
        comment,
      },
    });
    return { ok: Boolean(res?.ok) };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}

describe("normalizeValidIp", () => {
  it("accepts valid IPv4, normalizes IPv6 to lowercase, and unwraps IPv4-mapped IPv6", () => {
    expect(normalizeValidIp("198.51.100.7")).toBe("198.51.100.7");
    expect(normalizeValidIp(" 2001:DB8::1 ")).toBe("2001:db8::1");
    expect(normalizeValidIp("::ffff:127.0.0.1")).toBe("127.0.0.1");
    expect(normalizeValidIp("::FFFF:203.0.113.9")).toBe("203.0.113.9");
  });

  it("rejects empty, malformed, multi-value, or oversized values", () => {
    expect(normalizeValidIp("")).toBeNull();
    expect(normalizeValidIp("   ")).toBeNull();
    expect(normalizeValidIp("not-an-ip")).toBeNull();
    expect(normalizeValidIp("198.51.100.1, 198.51.100.2")).toBeNull();
    expect(normalizeValidIp("198.51.100.1:443")).toBeNull();
    expect(normalizeValidIp("1".repeat(60))).toBeNull();
  });
});

describe("resolveClientIp", () => {
  it("uses the socket remote address by default and ignores spoofed proxy headers", () => {
    const ip = resolveClientIp({
      socketAddress: "::ffff:127.0.0.1",
      getHeader: headerGetter({
        "x-nf-client-connection-ip": "198.51.100.1",
        "cf-connecting-ip": "198.51.100.2",
        "x-forwarded-for": "192.0.2.1, 10.0.0.1",
      }),
      env: {},
    });
    expect(ip).toBe("127.0.0.1");
  });

  it("trusts only the single configured TRUSTED_PROXY_HEADER", () => {
    expect(
      resolveClientIp({
        socketAddress: "10.0.0.5",
        getHeader: headerGetter({
          "x-nf-client-connection-ip": "203.0.113.10",
          "cf-connecting-ip": "198.51.100.99",
          "x-forwarded-for": "192.0.2.1",
        }),
        env: { TRUSTED_PROXY_HEADER: "x-nf-client-connection-ip" },
      }),
    ).toBe("203.0.113.10");

    // Falls back to socket address if configured header is missing or invalid
    expect(
      resolveClientIp({
        socketAddress: "10.0.0.5",
        getHeader: headerGetter({
          "x-nf-client-connection-ip": "spoofed-garbage",
          "cf-connecting-ip": "198.51.100.99",
        }),
        env: { TRUSTED_PROXY_HEADER: "x-nf-client-connection-ip" },
      }),
    ).toBe("10.0.0.5");

    // Refuses x-forwarded-for as TRUSTED_PROXY_HEADER
    expect(
      resolveClientIp({
        socketAddress: "10.0.0.5",
        getHeader: headerGetter({
          "x-forwarded-for": "192.0.2.1",
        }),
        env: { TRUSTED_PROXY_HEADER: "x-forwarded-for" },
      }),
    ).toBe("10.0.0.5");
  });

  it("selects the rightmost untrusted hop from x-forwarded-for when TRUSTED_PROXY_HOPS is set", () => {
    // 1 trusted proxy appended 203.0.113.5 after attacker-supplied 192.0.2.1, 10.0.0.1
    expect(
      resolveClientIp({
        socketAddress: "10.0.0.5",
        getHeader: headerGetter({
          "x-forwarded-for": "192.0.2.1, 10.0.0.1, 203.0.113.5",
        }),
        env: { TRUSTED_PROXY_HOPS: "1" },
      }),
    ).toBe("203.0.113.5");

    // 2 trusted proxies: CDN appended client IP, LB appended CDN IP
    expect(
      resolveClientIp({
        socketAddress: "10.0.0.5",
        getHeader: headerGetter({
          "x-forwarded-for": "192.0.2.1, 203.0.113.5, 198.51.100.10",
        }),
        env: { TRUSTED_PROXY_HOPS: "2" },
      }),
    ).toBe("203.0.113.5");

    // Chain shorter than TRUSTED_PROXY_HOPS falls back to socket address
    expect(
      resolveClientIp({
        socketAddress: "10.0.0.5",
        getHeader: headerGetter({
          "x-forwarded-for": "203.0.113.5",
        }),
        env: { TRUSTED_PROXY_HOPS: "2" },
      }),
    ).toBe("10.0.0.5");

    // Invalid TRUSTED_PROXY_HOPS values are ignored
    for (const invalid of ["0", "-1", "abc", "1.5"]) {
      expect(
        resolveClientIp({
          socketAddress: "10.0.0.5",
          getHeader: headerGetter({ "x-forwarded-for": "203.0.113.5" }),
          env: { TRUSTED_PROXY_HOPS: invalid },
        }),
      ).toBe("10.0.0.5");
    }
  });

  it("falls back to bounded unknown only when no valid IP is available", () => {
    expect(
      resolveClientIp({
        socketAddress: undefined,
        getHeader: headerGetter({ "x-nf-client-connection-ip": "198.51.100.1" }),
        env: {},
      }),
    ).toBe(UNKNOWN_CLIENT_IP);
  });
});

describe("buildAtomicRateLimitQuery", () => {
  it("generates an atomic INSERT ... ON CONFLICT DO UPDATE ... WHERE ... RETURNING statement", () => {
    const sqlClient = postgres("postgres://localhost:5432/unused", { max: 1 });
    const realDrizzleDb = drizzle(sqlClient);
    const query = buildAtomicRateLimitQuery(realDrizzleDb, {
      key: "comment:127.0.0.1",
      limit: COMMENT_PER_IP_LIMIT,
      windowMs: 15 * 60 * 1000,
      now: new Date("2026-01-01T00:15:00.000Z"),
    });
    const compiled = query.toSQL();
    expect(compiled.sql).toContain('insert into "sign_in_attempts"');
    expect(compiled.sql).toContain('on conflict ("key") do update set');
    expect(compiled.sql).toContain("CASE WHEN");
    expect(compiled.sql).toContain("where (");
    expect(compiled.sql).toContain('returning "attempts"');
  });
});

describe("publishComment rate limiting", () => {
  const originalHeaderEnv = process.env["TRUSTED_PROXY_HEADER"];
  const originalHopsEnv = process.env["TRUSTED_PROXY_HOPS"];

  beforeEach(() => {
    delete process.env["TRUSTED_PROXY_HEADER"];
    delete process.env["TRUSTED_PROXY_HOPS"];
    testState.buckets.clear();
    testState.comments = [];
    testState.now = new Date("2026-01-01T00:00:00.000Z");
    testState.request = { socketAddress: "127.0.0.1", headers: {} };
  });

  afterEach(() => {
    if (originalHeaderEnv === undefined) {
      delete process.env["TRUSTED_PROXY_HEADER"];
    } else {
      process.env["TRUSTED_PROXY_HEADER"] = originalHeaderEnv;
    }
    if (originalHopsEnv === undefined) {
      delete process.env["TRUSTED_PROXY_HOPS"];
    } else {
      process.env["TRUSTED_PROXY_HOPS"] = originalHopsEnv;
    }
  });

  it("blocks rotating x-nf-client-connection-ip headers from one client after 5 comments", async () => {
    let nfOk = 0;
    let lastError: string | undefined;
    for (let i = 1; i <= 6; i++) {
      const r = await postComment(`nf-${i}`, {
        "x-nf-client-connection-ip": `198.51.100.${i}`,
      });
      if (r.ok) nfOk++;
      else lastError = r.error;
    }
    expect(nfOk).toBe(5);
    expect(lastError).toBe(COMMENT_RATE_LIMIT_ERROR);
    expect(Array.from(testState.buckets.keys()).sort()).toEqual([
      "comment-global",
      "comment:127.0.0.1",
    ]);
  });

  it("blocks rotating cf-connecting-ip headers from one client after 5 comments", async () => {
    let cfOk = 0;
    let lastError: string | undefined;
    for (let i = 1; i <= 6; i++) {
      const r = await postComment(`cf-${i}`, {
        "cf-connecting-ip": `198.51.100.${i}`,
      });
      if (r.ok) cfOk++;
      else lastError = r.error;
    }
    expect(cfOk).toBe(5);
    expect(lastError).toBe(COMMENT_RATE_LIMIT_ERROR);
    expect(testState.buckets.size).toBe(2);
  });

  it("blocks rotating leftmost x-forwarded-for values from one client after 5 comments", async () => {
    let xffOk = 0;
    let lastError: string | undefined;
    for (let i = 1; i <= 6; i++) {
      const r = await postComment(`xff-${i}`, {
        "x-forwarded-for": `192.0.2.${i}, 10.0.0.1`,
      });
      if (r.ok) xffOk++;
      else lastError = r.error;
    }
    expect(xffOk).toBe(5);
    expect(lastError).toBe(COMMENT_RATE_LIMIT_ERROR);
    expect(testState.buckets.size).toBe(2);
  });

  it("blocks rotating leftmost x-forwarded-for values even when TRUSTED_PROXY_HOPS=1", async () => {
    process.env["TRUSTED_PROXY_HOPS"] = "1";
    let xffOk = 0;
    let lastError: string | undefined;
    for (let i = 1; i <= 6; i++) {
      const r = await postComment(
        `xff-hop-${i}`,
        { "x-forwarded-for": `192.0.2.${i}, 203.0.113.42` },
        "10.0.0.1",
      );
      if (r.ok) xffOk++;
      else lastError = r.error;
    }
    expect(xffOk).toBe(5);
    expect(lastError).toBe(COMMENT_RATE_LIMIT_ERROR);
    expect(testState.buckets.has("comment:203.0.113.42")).toBe(true);
    expect(testState.buckets.size).toBe(2);
  });

  it("stops distributed flooding via the global comment cap", async () => {
    let totalOk = 0;
    let rejected = 0;

    // 11 distinct client IPs posting up to 5 comments each (55 total attempts)
    for (let ipIdx = 1; ipIdx <= 11; ipIdx++) {
      for (let req = 1; req <= 5; req++) {
        const r = await postComment(`distributed-${ipIdx}-${req}`, {}, `203.0.113.${ipIdx}`);
        if (r.ok) totalOk++;
        else rejected++;
      }
    }

    expect(totalOk).toBe(COMMENT_GLOBAL_LIMIT);
    expect(rejected).toBe(5);
    expect(testState.buckets.get(COMMENT_GLOBAL_KEY)?.attempts).toBe(COMMENT_GLOBAL_LIMIT);
  });

  it("does not consume global cap quota when per-IP bucket rejects a request", async () => {
    for (let i = 1; i <= 8; i++) {
      await postComment(`spam-${i}`, {}, "203.0.113.77");
    }
    expect(testState.buckets.get("comment:203.0.113.77")?.attempts).toBe(5);
    expect(testState.buckets.get(COMMENT_GLOBAL_KEY)?.attempts).toBe(5);
  });

  it("resets counters cleanly after the rate-limit window expires", async () => {
    const db = createMockDb();
    for (let i = 1; i <= 5; i++) {
      await enforceCommentRateLimit(db, "203.0.113.88", testState.now);
    }
    await expect(enforceCommentRateLimit(db, "203.0.113.88", testState.now)).rejects.toThrow(
      COMMENT_RATE_LIMIT_ERROR,
    );

    // Advance 16 minutes -> per-IP window expired
    testState.now = new Date(testState.now.getTime() + 16 * 60 * 1000);
    await expect(
      enforceCommentRateLimit(db, "203.0.113.88", testState.now),
    ).resolves.toBeUndefined();
  });
});
