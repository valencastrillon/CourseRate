import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { eq } from "drizzle-orm";

export const getAdminStatus = createServerFn({ method: "GET" }).handler(async () => {
  const { isAdministrator } = await import("./admin.server");
  return { isAdmin: await isAdministrator() };
});

export const signInAdmin = createServerFn({ method: "POST" })
  .inputValidator(z.object({ password: z.string().min(1).max(256) }))
  .handler(async ({ data }) => {
    const { db } = await import("@/db");
    const { signInAttempts } = await import("../../drizzle/schema");
    const {
      adminSession,
      consumeSignInAttempt,
      expectedPasswordHash,
      passwordMatches,
      resolveClientIp,
    } = await import("./admin.server");
    const clientIp = resolveClientIp();
    if (!clientIp) return { ok: false, reason: "setup" };
    const key = `admin:${clientIp}`;
    const allowed = await consumeSignInAttempt(db, key);
    if (!allowed) return { ok: false, reason: "attempts" };
    const expected = expectedPasswordHash();
    if (!expected) return { ok: false, reason: "setup" };
    if (!passwordMatches(data.password)) return { ok: false, reason: "password" };
    const session = await adminSession();
    await session.update({ passwordHash: expected.toString("hex") });
    await db.delete(signInAttempts).where(eq(signInAttempts.key, key));
    return { ok: true, reason: "" };
  });

export const signOutAdmin = createServerFn({ method: "POST" }).handler(async () => {
  const { adminSession } = await import("./admin.server");
  await (await adminSession()).clear();
  return { ok: true };
});
