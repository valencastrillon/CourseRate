import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";

const mocks = vi.hoisted(() => ({
  getRequestHeader: vi.fn<(name: string) => string | undefined>(),
  expectedPasswordHash: vi.fn<() => Buffer | null>(),
  passwordMatches: vi.fn<(password: string) => boolean>(),
  sessionUpdate: vi.fn<(data: { passwordHash: string }) => Promise<void>>(),
  adminSession: vi.fn(),
  db: {
    execute: vi.fn<(query: SQL) => Promise<Array<{ allowed?: boolean }>>>(),
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteWhere: vi.fn(),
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

vi.mock("@tanstack/react-start/server", () => ({
  getRequestHeader: mocks.getRequestHeader,
}));

vi.mock("@/db", () => ({
  db: mocks.db,
}));

vi.mock("@/lib/admin.server", () => ({
  adminSession: mocks.adminSession,
  expectedPasswordHash: mocks.expectedPasswordHash,
  passwordMatches: mocks.passwordMatches,
}));

import { signInAdmin } from "@/lib/admin.functions";

const dialect = new PgDialect();

function getExecutedQuery(callIndex = 0) {
  const call = mocks.db.execute.mock.calls[callIndex];
  if (!call) throw new Error(`Expected db.execute call at index ${callIndex}`);
  return dialect.sqlToQuery(call[0]);
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getRequestHeader.mockReturnValue("203.0.113.10");
  mocks.expectedPasswordHash.mockReturnValue(Buffer.from("abcd1234", "hex"));
  mocks.passwordMatches.mockReturnValue(true);
  mocks.sessionUpdate.mockResolvedValue(undefined);
  mocks.adminSession.mockResolvedValue({ update: mocks.sessionUpdate });
  mocks.db.execute.mockResolvedValue([{ allowed: true }]);
  mocks.db.deleteWhere.mockResolvedValue(undefined);
  mocks.db.delete.mockReturnValue({ where: mocks.db.deleteWhere });
});

describe("signInAdmin atomic rate limit", () => {
  it("uses one atomic execute query and clears attempts on successful login", async () => {
    const result = await signInAdmin({ data: { password: "correct-password-123" } });

    expect(result).toEqual({ ok: true, reason: "" });
    expect(mocks.db.execute).toHaveBeenCalledTimes(1);
    expect(mocks.db.select).not.toHaveBeenCalled();
    expect(mocks.db.insert).not.toHaveBeenCalled();
    expect(mocks.db.update).not.toHaveBeenCalled();
    expect(mocks.db.delete).toHaveBeenCalledTimes(1);
    expect(mocks.db.deleteWhere).toHaveBeenCalledTimes(1);
    expect(mocks.sessionUpdate).toHaveBeenCalledWith({ passwordHash: "abcd1234" });

    const executedQuery = getExecutedQuery();
    expect(executedQuery.sql).toContain(
      "public.take_sign_in_attempt($1, 5, interval '15 minutes')",
    );
    expect(executedQuery.sql).toContain(
      "public.take_sign_in_attempt('admin-global', 50, interval '60 minutes')",
    );
    expect(executedQuery.sql).toContain("ELSE false");
    expect(executedQuery.sql).toContain("END AS allowed");
    expect(executedQuery.params).toEqual(["admin:203.0.113.10"]);
  });

  it("returns attempts error after one execute query when rate limited", async () => {
    mocks.db.execute.mockResolvedValue([{ allowed: false }]);

    const result = await signInAdmin({ data: { password: "correct-password-123" } });

    expect(result).toEqual({ ok: false, reason: "attempts" });
    expect(mocks.db.execute).toHaveBeenCalledTimes(1);
    expect(mocks.db.select).not.toHaveBeenCalled();
    expect(mocks.db.insert).not.toHaveBeenCalled();
    expect(mocks.db.update).not.toHaveBeenCalled();
    expect(mocks.db.delete).not.toHaveBeenCalled();
    expect(mocks.expectedPasswordHash).not.toHaveBeenCalled();
    expect(mocks.sessionUpdate).not.toHaveBeenCalled();
  });

  it("returns attempts error when execute returns an empty result set", async () => {
    mocks.db.execute.mockResolvedValue([]);

    const result = await signInAdmin({ data: { password: "correct-password-123" } });

    expect(result).toEqual({ ok: false, reason: "attempts" });
    expect(mocks.db.execute).toHaveBeenCalledTimes(1);
    expect(mocks.db.delete).not.toHaveBeenCalled();
    expect(mocks.sessionUpdate).not.toHaveBeenCalled();
  });

  it("returns password error after one execute query and does not delete attempts", async () => {
    mocks.passwordMatches.mockReturnValue(false);

    const result = await signInAdmin({ data: { password: "wrong-password" } });

    expect(result).toEqual({ ok: false, reason: "password" });
    expect(mocks.db.execute).toHaveBeenCalledTimes(1);
    expect(mocks.db.select).not.toHaveBeenCalled();
    expect(mocks.db.insert).not.toHaveBeenCalled();
    expect(mocks.db.update).not.toHaveBeenCalled();
    expect(mocks.db.delete).not.toHaveBeenCalled();
    expect(mocks.sessionUpdate).not.toHaveBeenCalled();
  });

  it("returns setup error after one execute query when admin password is not configured", async () => {
    mocks.expectedPasswordHash.mockReturnValue(null);

    const result = await signInAdmin({ data: { password: "some-password" } });

    expect(result).toEqual({ ok: false, reason: "setup" });
    expect(mocks.db.execute).toHaveBeenCalledTimes(1);
    expect(mocks.db.delete).not.toHaveBeenCalled();
    expect(mocks.sessionUpdate).not.toHaveBeenCalled();
  });

  it("falls back to admin:none when cf-connecting-ip header is missing", async () => {
    mocks.getRequestHeader.mockReturnValue(undefined);

    const result = await signInAdmin({ data: { password: "correct-password-123" } });

    expect(result).toEqual({ ok: true, reason: "" });
    const executedQuery = getExecutedQuery();
    expect(executedQuery.params).toEqual(["admin:none"]);
  });
});
