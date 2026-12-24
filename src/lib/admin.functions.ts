import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const getAdminStatus = createServerFn({ method: "GET" }).handler(async () => {
  const { isAdministrator } = await import("./admin.server");
  return { isAdmin: await isAdministrator() };
});
export const signInAdmin = createServerFn({ method: "POST" })
  .inputValidator(z.object({ password: z.string().min(1).max(256) }))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { getRequestHeader } = await import("@tanstack/react-start/server");
    const { adminSession, expectedPasswordHash, passwordMatches } = await import("./admin.server");
    const address = getRequestHeader("cf-connecting-ip") ?? "none";
    const keys = [`admin:${address}`, "admin-global"];
    for (const [index, key] of keys.entries()) {
      const { data: allowed, error } = await supabaseAdmin.rpc("take_sign_in_attempt", {
        _key: key,
        _limit: index === 0 ? 5 : 50,
        _window: index === 0 ? "15 minutes" : "1 hour",
      });
      if (error || allowed !== true) return { ok: false, reason: "attempts" };
    }
    const expected = expectedPasswordHash();
    if (!expected) return { ok: false, reason: "setup" };
    if (!passwordMatches(data.password)) return { ok: false, reason: "password" };
    const session = await adminSession();
    await session.update({ passwordHash: expected.toString("hex") });
    await supabaseAdmin.from("sign_in_attempts").delete().in("key", keys);
    return { ok: true, reason: "" };
  });
export const signOutAdmin = createServerFn({ method: "POST" }).handler(async () => {
  const { adminSession } = await import("./admin.server");
  await (await adminSession()).clear();
  return { ok: true };
});
