import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";

const mocks = vi.hoisted(() => ({
  resolveClientIp: vi.fn<() => string | null>(),
  consumeSignInAttempt: vi.fn<(database: unknown, key: string) => Promise<boolean>>(),
  expectedPasswordHash: vi.fn<() => Buffer | null>(),
  passwordMatches: vi.fn<(password: string) => boolean>(),
  sessionUpdate: vi.fn<(data: { passwordHash: string }) => Promise<void>>(),
  adminSession: vi.fn(),
  db: {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteWhere: vi.fn<(condition: SQL) => Promise<void>>(),
  },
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

vi.mock("@/db", () => ({
  db: mocks.db,
}));

vi.mock("@/lib/admin.server", () => ({
  adminSession: mocks.adminSession,
  consumeSignInAttempt: mocks.consumeSignInAttempt,
  expectedPasswordHash: mocks.expectedPasswordHash,
  passwordMatches: mocks.passwordMatches,
  resolveClientIp: mocks.resolveClientIp,
}));

import { signInAdmin } from "@/lib/admin.functions";

const dialect = new PgDialect();

beforeEach(() => {
  vi.clearAllMocks();
  mocks.resolveClientIp.mockReturnValue("203.0.113.10");
  mocks.consumeSignInAttempt.mockResolvedValue(true);
  mocks.expectedPasswordHash.mockReturnValue(Buffer.from("abcd1234", "hex"));
  mocks.passwordMatches.mockReturnValue(true);
  mocks.sessionUpdate.mockResolvedValue(undefined);
  mocks.adminSession.mockResolvedValue({ update: mocks.sessionUpdate });
  mocks.db.deleteWhere.mockResolvedValue(undefined);
  mocks.db.delete.mockReturnValue({ where: mocks.db.deleteWhere });
});

describe("signInAdmin rate limit and authentication flow", () => {
  it("delegates rate limiting to consumeSignInAttempt and clears the IP key on success", async () => {
    const result = await signInAdmin({ data: { password: "correct-password-123" } });

    expect(result).toEqual({ ok: true, reason: "" });
    expect(mocks.resolveClientIp).toHaveBeenCalledTimes(1);
    expect(mocks.consumeSignInAttempt).toHaveBeenCalledTimes(1);
    expect(mocks.consumeSignInAttempt).toHaveBeenCalledWith(mocks.db, "admin:203.0.113.10");
    expect(mocks.db.select).not.toHaveBeenCalled();
    expect(mocks.db.insert).not.toHaveBeenCalled();
    expect(mocks.db.update).not.toHaveBeenCalled();
    expect(mocks.db.delete).toHaveBeenCalledTimes(1);
    expect(mocks.db.deleteWhere).toHaveBeenCalledTimes(1);
    expect(mocks.sessionUpdate).toHaveBeenCalledWith({ passwordHash: "abcd1234" });

    const deleteCondition = mocks.db.deleteWhere.mock.calls[0]?.[0];
    expect(deleteCondition).toBeDefined();
    const compiled = dialect.sqlToQuery(deleteCondition!);
    expect(compiled.params).toEqual(["admin:203.0.113.10"]);
  });

  it("returns attempts error when consumeSignInAttempt denies the attempt", async () => {
    mocks.consumeSignInAttempt.mockResolvedValue(false);

    const result = await signInAdmin({ data: { password: "correct-password-123" } });

    expect(result).toEqual({ ok: false, reason: "attempts" });
    expect(mocks.consumeSignInAttempt).toHaveBeenCalledTimes(1);
    expect(mocks.db.delete).not.toHaveBeenCalled();
    expect(mocks.expectedPasswordHash).not.toHaveBeenCalled();
    expect(mocks.sessionUpdate).not.toHaveBeenCalled();
  });

  it("returns setup error when client IP cannot be resolved", async () => {
    mocks.resolveClientIp.mockReturnValue(null);

    const result = await signInAdmin({ data: { password: "correct-password-123" } });

    expect(result).toEqual({ ok: false, reason: "setup" });
    expect(mocks.consumeSignInAttempt).not.toHaveBeenCalled();
    expect(mocks.db.delete).not.toHaveBeenCalled();
    expect(mocks.expectedPasswordHash).not.toHaveBeenCalled();
    expect(mocks.sessionUpdate).not.toHaveBeenCalled();
  });

  it("returns password error when password does not match and does not delete attempts", async () => {
    mocks.passwordMatches.mockReturnValue(false);

    const result = await signInAdmin({ data: { password: "wrong-password" } });

    expect(result).toEqual({ ok: false, reason: "password" });
    expect(mocks.consumeSignInAttempt).toHaveBeenCalledTimes(1);
    expect(mocks.db.delete).not.toHaveBeenCalled();
    expect(mocks.sessionUpdate).not.toHaveBeenCalled();
  });

  it("returns setup error when admin password is not configured", async () => {
    mocks.expectedPasswordHash.mockReturnValue(null);

    const result = await signInAdmin({ data: { password: "some-password" } });

    expect(result).toEqual({ ok: false, reason: "setup" });
    expect(mocks.consumeSignInAttempt).toHaveBeenCalledTimes(1);
    expect(mocks.db.delete).not.toHaveBeenCalled();
    expect(mocks.sessionUpdate).not.toHaveBeenCalled();
  });
});
