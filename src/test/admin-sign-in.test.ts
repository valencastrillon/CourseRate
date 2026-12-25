import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { PgDialect } from "drizzle-orm/pg-core";
import {
  ADMIN_SIGN_IN_LIMIT,
  ADMIN_SIGN_IN_WINDOW_MS,
  consumeSignInAttempt,
  normalizeValidIp,
  resolveClientIp,
} from "@/lib/admin.server";
import { signInAttempts } from "../../drizzle/schema";

interface AttemptRow {
  key: string;
  attempts: number;
  window_start: Date;
}

const requestState = vi.hoisted(() => ({
  headers: {} as Record<string, string | undefined>,
  socketIp: undefined as string | undefined,
  sessionUpdates: [] as Array<Record<string, unknown>>,
}));

const dbStore = vi.hoisted(() => ({
  rows: new Map<string, AttemptRow>(),
  lastUpsertSql: "" as string,
  lastDeleteSql: "" as string,
}));

const pgDialect = new PgDialect();

function createFakeDb() {
  return {
    delete: (table: unknown) => ({
      where: async (condition: unknown) => {
        if (table !== signInAttempts) return;
        const compiled = pgDialect.sqlToQuery(condition as Parameters<PgDialect["sqlToQuery"]>[0]);
        dbStore.lastDeleteSql = compiled.sql;
        if (compiled.sql.includes("<")) {
          const cutoff = new Date(compiled.params[0] as string | Date);
          for (const [k, row] of dbStore.rows.entries()) {
            if (row.window_start.getTime() < cutoff.getTime()) {
              dbStore.rows.delete(k);
            }
          }
        } else if (compiled.sql.includes("=")) {
          const key = String(compiled.params[0]);
          dbStore.rows.delete(key);
        }
      },
    }),
    insert: (table: unknown) => ({
      values: (value: AttemptRow) => ({
        onConflictDoUpdate: (config: {
          target: unknown;
          set: { attempts: unknown; window_start: unknown };
        }) => ({
          returning: async () => {
            if (table !== signInAttempts) return [];
            const attemptsCompiled = pgDialect.sqlToQuery(
              config.set.attempts as Parameters<PgDialect["sqlToQuery"]>[0],
            );
            dbStore.lastUpsertSql = attemptsCompiled.sql;

            const existing = dbStore.rows.get(value.key);
            const cutoffParam = attemptsCompiled.params[0];
            const cutoff = new Date(String(cutoffParam));
            if (!existing) {
              const created: AttemptRow = {
                key: value.key,
                attempts: value.attempts,
                window_start: value.window_start,
              };
              dbStore.rows.set(value.key, created);
              return [{ attempts: created.attempts }];
            }
            if (existing.window_start.getTime() < cutoff.getTime()) {
              const reset: AttemptRow = {
                key: value.key,
                attempts: 1,
                window_start: value.window_start,
              };
              dbStore.rows.set(value.key, reset);
              return [{ attempts: reset.attempts }];
            }
            const nextAttempts = Math.min(existing.attempts + 1, ADMIN_SIGN_IN_LIMIT + 1);
            const updated: AttemptRow = {
              ...existing,
              attempts: nextAttempts,
            };
            dbStore.rows.set(value.key, updated);
            return [{ attempts: updated.attempts }];
          },
        }),
      }),
    }),
  };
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
  getRequestHeader: (name: string) => requestState.headers[name.toLowerCase()],
  getRequestIP: (opts?: { xForwardedFor?: boolean }) => {
    if (opts?.xForwardedFor) {
      throw new Error("xForwardedFor must remain disabled when reading socket IP");
    }
    return requestState.socketIp;
  },
  setResponseHeader: vi.fn(),
  useSession: async () => ({
    data: {},
    update: async (payload: Record<string, unknown>) => {
      requestState.sessionUpdates.push(payload);
    },
    clear: async () => {},
  }),
}));

vi.mock("@/db", () => ({
  db: createFakeDb(),
}));

import { signInAdmin } from "@/lib/admin.functions";

const VALID_PASSWORD = "correct-admin-password-123";
const WRONG_PASSWORD = "wrong-password-123";

describe("Client IP normalization and resolution", () => {
  const originalTrustedHeader = process.env["TRUSTED_IP_HEADER"];

  afterEach(() => {
    if (originalTrustedHeader === undefined) {
      delete process.env["TRUSTED_IP_HEADER"];
    } else {
      process.env["TRUSTED_IP_HEADER"] = originalTrustedHeader;
    }
  });

  it("validates IPv4/IPv6 addresses and rejects invalid or spoofed values", () => {
    expect(normalizeValidIp("203.0.113.10")).toBe("203.0.113.10");
    expect(normalizeValidIp(" 127.0.0.1 ")).toBe("127.0.0.1");
    expect(normalizeValidIp("::1")).toBe("::1");
    expect(normalizeValidIp("2001:DB8::1")).toBe("2001:db8::1");
    expect(normalizeValidIp("::ffff:198.51.100.5")).toBe("198.51.100.5");

    expect(normalizeValidIp("")).toBeNull();
    expect(normalizeValidIp("none")).toBeNull();
    expect(normalizeValidIp("not-an-ip")).toBeNull();
    expect(normalizeValidIp("1.2.3.4, 5.6.7.8")).toBeNull();
    expect(normalizeValidIp("1.2.3.4:8080")).toBeNull();
    expect(normalizeValidIp("999.999.999.999")).toBeNull();
  });

  it("ignores spoofed cf-connecting-ip when TRUSTED_IP_HEADER is unset", () => {
    delete process.env["TRUSTED_IP_HEADER"];
    const ip = resolveClientIp({
      readHeader: (name) => (name === "cf-connecting-ip" ? "198.51.100.99" : undefined),
      readSocketIp: () => "203.0.113.42",
    });
    expect(ip).toBe("203.0.113.42");
  });

  it("trusts only the explicitly configured TRUSTED_IP_HEADER", () => {
    process.env["TRUSTED_IP_HEADER"] = "x-nf-client-connection-ip";
    const ip = resolveClientIp({
      readHeader: (name) => {
        if (name === "cf-connecting-ip") return "198.51.100.99";
        if (name === "x-nf-client-connection-ip") return "203.0.113.77";
        return undefined;
      },
      readSocketIp: () => "127.0.0.1",
    });
    expect(ip).toBe("203.0.113.77");
  });

  it("falls back to socket IP when configured header is missing or invalid", () => {
    process.env["TRUSTED_IP_HEADER"] = "cf-connecting-ip";
    const ip = resolveClientIp({
      readHeader: () => "invalid-header-value",
      readSocketIp: () => "127.0.0.1",
    });
    expect(ip).toBe("127.0.0.1");
  });

  it("returns null rather than 'none' when no valid client IP is available", () => {
    delete process.env["TRUSTED_IP_HEADER"];
    const ip = resolveClientIp({
      readHeader: () => undefined,
      readSocketIp: () => undefined,
    });
    expect(ip).toBeNull();
  });
});

describe("signInAdmin throttling and trusted IP boundary", () => {
  const originalPassword = process.env["ADMIN_PASSWORD"];
  const originalSessionSecret = process.env["ADMIN_SESSION_SECRET"];
  const originalTrustedHeader = process.env["TRUSTED_IP_HEADER"];

  beforeEach(() => {
    dbStore.rows.clear();
    dbStore.lastDeleteSql = "";
    dbStore.lastUpsertSql = "";
    requestState.headers = {};
    requestState.socketIp = undefined;
    requestState.sessionUpdates = [];
    process.env["ADMIN_PASSWORD"] = VALID_PASSWORD;
    process.env["ADMIN_SESSION_SECRET"] = "0123456789abcdef0123456789abcdef";
    delete process.env["TRUSTED_IP_HEADER"];
    vi.useRealTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    if (originalPassword === undefined) delete process.env["ADMIN_PASSWORD"];
    else process.env["ADMIN_PASSWORD"] = originalPassword;
    if (originalSessionSecret === undefined) delete process.env["ADMIN_SESSION_SECRET"];
    else process.env["ADMIN_SESSION_SECRET"] = originalSessionSecret;
    if (originalTrustedHeader === undefined) delete process.env["TRUSTED_IP_HEADER"];
    else process.env["TRUSTED_IP_HEADER"] = originalTrustedHeader;
  });

  it("ignores spoofed cf-connecting-ip headers when untrusted and throttles by socket IP", async () => {
    requestState.socketIp = "198.51.100.10";

    for (let attempt = 1; attempt <= ADMIN_SIGN_IN_LIMIT; attempt++) {
      requestState.headers = { "cf-connecting-ip": `203.0.113.${attempt}` };
      const result = await signInAdmin({ data: { password: WRONG_PASSWORD } });
      expect(result).toEqual({ ok: false, reason: "password" });
    }

    // 6th attempt with yet another spoofed cf-connecting-ip is still throttled
    requestState.headers = { "cf-connecting-ip": "203.0.113.200" };
    const blocked = await signInAdmin({ data: { password: VALID_PASSWORD } });
    expect(blocked).toEqual({ ok: false, reason: "attempts" });

    // Only the socket IP bucket exists; no spoofed keys and no admin-global key
    expect([...dbStore.rows.keys()]).toEqual(["admin:198.51.100.10"]);
    expect(dbStore.rows.has("admin-global")).toBe(false);
    expect(dbStore.lastUpsertSql).toContain("CASE WHEN");
  });

  it("does not collapse missing proxy headers into admin:none or lock out another client IP", async () => {
    process.env["TRUSTED_IP_HEADER"] = "x-nf-client-connection-ip";
    requestState.headers = {};
    requestState.socketIp = undefined;

    for (let i = 0; i < 6; i++) {
      const result = await signInAdmin({ data: { password: WRONG_PASSWORD } });
      expect(result).toEqual({ ok: false, reason: "setup" });
    }
    expect(dbStore.rows.size).toBe(0);
    expect(dbStore.rows.has("admin:none")).toBe(false);

    // Legitimate administrator with a trusted IP header can still sign in
    requestState.headers = { "x-nf-client-connection-ip": "203.0.113.50" };
    const login = await signInAdmin({ data: { password: VALID_PASSWORD } });
    expect(login).toEqual({ ok: true, reason: "" });
    expect(requestState.sessionUpdates).toHaveLength(1);
    expect(dbStore.rows.has("admin:203.0.113.50")).toBe(false);
  });

  it("allows valid admin login from another IP after an attacker IP is locked out", async () => {
    requestState.socketIp = "198.51.100.25";
    for (let i = 0; i < ADMIN_SIGN_IN_LIMIT + 1; i++) {
      await signInAdmin({ data: { password: WRONG_PASSWORD } });
    }
    expect(await signInAdmin({ data: { password: WRONG_PASSWORD } })).toEqual({
      ok: false,
      reason: "attempts",
    });

    // Different IP is unaffected (no shared admin-global lockout)
    requestState.socketIp = "203.0.113.88";
    const login = await signInAdmin({ data: { password: VALID_PASSWORD } });
    expect(login).toEqual({ ok: true, reason: "" });
    expect(dbStore.rows.has("admin-global")).toBe(false);
    expect(dbStore.rows.has("admin:203.0.113.88")).toBe(false);
    expect(dbStore.rows.has("admin:198.51.100.25")).toBe(true);
  });

  it("prunes expired rows and allows sign-in after the rate-limit window expires", async () => {
    const start = new Date("2026-12-24T12:00:00.000Z");
    const db = createFakeDb() as unknown as Parameters<typeof consumeSignInAttempt>[0];

    // Seed an expired row for an old IP and exhaust attempts for the active IP
    dbStore.rows.set("admin:192.0.2.1", {
      key: "admin:192.0.2.1",
      attempts: 5,
      window_start: new Date(start.getTime() - ADMIN_SIGN_IN_WINDOW_MS - 1000),
    });

    for (let i = 0; i < ADMIN_SIGN_IN_LIMIT; i++) {
      expect(await consumeSignInAttempt(db, "admin:198.51.100.77", start)).toBe(true);
    }
    expect(await consumeSignInAttempt(db, "admin:198.51.100.77", start)).toBe(false);

    // Expired row was pruned during the rate-limit check
    expect(dbStore.rows.has("admin:192.0.2.1")).toBe(false);
    expect(dbStore.lastDeleteSql).toContain("<");

    // Once the window expires, the previously locked-out IP is pruned and allowed again
    const afterWindow = new Date(start.getTime() + ADMIN_SIGN_IN_WINDOW_MS + 1000);
    expect(await consumeSignInAttempt(db, "admin:198.51.100.77", afterWindow)).toBe(true);
    expect(dbStore.rows.get("admin:198.51.100.77")?.attempts).toBe(1);
  });
});
