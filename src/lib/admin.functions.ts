import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { eq, inArray } from "drizzle-orm";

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
    const keys = [`admin:${address}`, "admin-global"];
    const now = new Date();
    for (const [index, key] of keys.entries()) {
      const limit = index === 0 ? 5 : 50;
      const windowMs = (index === 0 ? 15 : 60) * 60 * 1000;
      const [existing] = await db
        .select()
        .from(signInAttempts)
        .where(eq(signInAttempts.key, key))
        .limit(1);
      if (!existing || now.getTime() - existing.window_start.getTime() > windowMs) {
        await db
          .insert(signInAttempts)
          .values({ key, attempts: 1, window_start: now })
          .onConflictDoUpdate({
            target: signInAttempts.key,
            set: { attempts: 1, window_start: now },
          });
      } else if (existing.attempts >= limit) {
        return { ok: false, reason: "attempts" };
      } else {
        await db
          .update(signInAttempts)
          .set({ attempts: existing.attempts + 1 })
          .where(eq(signInAttempts.key, key));
      }
    }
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
