import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { inArray, sql } from "drizzle-orm";

export const getAdminStatus = createServerFn({ method: "GET" }).handler(async () => {
  const { isAdministrator } = await import("./admin.server");
  return { isAdmin: await isAdministrator() };
});

export const signInAdmin = createServerFn({ method: "POST" })
  .inputValidator(z.object({ password: z.string().min(1).max(256) }))
  .handler(async ({ data }) => {
    const { db } = await import("@/db");
    const { signInAttempts } = await import("../../drizzle/schema");
    const { getRequestHeader } = await import("@tanstack/react-start/server");
    const { adminSession, expectedPasswordHash, passwordMatches } = await import("./admin.server");
    const address = getRequestHeader("cf-connecting-ip") ?? "none";
    const ipKey = `admin:${address}`;
    const keys = [ipKey, "admin-global"];
    const [attempt] = await db.execute<{ allowed: boolean }>(sql`
      SELECT CASE
        WHEN public.take_sign_in_attempt(${ipKey}, 5, interval '15 minutes')
        THEN public.take_sign_in_attempt('admin-global', 50, interval '60 minutes')
        ELSE false
      END AS allowed
    `);
    if (attempt?.allowed !== true) return { ok: false, reason: "attempts" };
    const expected = expectedPasswordHash();
    if (!expected) return { ok: false, reason: "setup" };
    if (!passwordMatches(data.password)) return { ok: false, reason: "password" };
    const session = await adminSession();
    await session.update({ passwordHash: expected.toString("hex") });
    await db.delete(signInAttempts).where(inArray(signInAttempts.key, keys));
    return { ok: true, reason: "" };
  });

export const signOutAdmin = createServerFn({ method: "POST" }).handler(async () => {
  const { adminSession } = await import("./admin.server");
  await (await adminSession()).clear();
  return { ok: true };
});
