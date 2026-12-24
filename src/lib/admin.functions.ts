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
    const rateLimits = [
      { key: `admin:${address}`, limit: 5, windowInterval: "15 minutes" },
      { key: "admin-global", limit: 50, windowInterval: "60 minutes" },
    ] as const;
    const keys = rateLimits.map((entry) => entry.key);
    for (const { key, limit, windowInterval } of rateLimits) {
      const [record] = await db
        .insert(signInAttempts)
        .values({ key, attempts: 1, window_start: sql`now()` })
        .onConflictDoUpdate({
          target: signInAttempts.key,
          set: {
            attempts: sql`CASE WHEN ${signInAttempts.window_start} < now() - (${windowInterval}::interval) THEN 1 ELSE ${signInAttempts.attempts} + 1 END`,
            window_start: sql`CASE WHEN ${signInAttempts.window_start} < now() - (${windowInterval}::interval) THEN now() ELSE ${signInAttempts.window_start} END`,
          },
        })
        .returning({ attempts: signInAttempts.attempts });
      if (!record || record.attempts > limit) {
        return { ok: false, reason: "attempts" };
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
