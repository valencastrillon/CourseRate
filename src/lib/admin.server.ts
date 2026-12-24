import { createHash, timingSafeEqual } from "node:crypto";
import { useSession, setResponseHeader } from "@tanstack/react-start/server";
import { requireOwner } from "./personal-courses";

export function passwordHash(value: string) {
  return createHash("sha256").update(value, "utf8").digest();
}
export function expectedPasswordHash() {
  const password = process.env["ADMIN_PASSWORD"];
  return password && password.length >= 12 ? passwordHash(password) : null;
}
export function passwordMatches(password: string) {
  const expected = expectedPasswordHash();
  return expected !== null && timingSafeEqual(passwordHash(password), expected);
}
export async function adminSession() {
  setResponseHeader("Cache-Control", "private, no-store");
  const secret = process.env["ADMIN_SESSION_SECRET"];
  if (!secret || secret.length < 32) throw new Error("Configura el acceso privado.");
  // This is TanStack Start’s server session utility, not a React hook.
  // eslint-disable-next-line react-hooks/rules-of-hooks
  return useSession<{ passwordHash?: string }>({
    password: secret,
    name: "courserate-admin-v1",
    maxAge: 60 * 60 * 8,
    cookie: { httpOnly: true, secure: true, sameSite: "none", partitioned: true, path: "/" },
  });
}
export async function isAdministrator() {
  const expected = expectedPasswordHash();
  if (!expected || !process.env["ADMIN_SESSION_SECRET"]) return false;
  const session = await adminSession();
  return session.data.passwordHash === expected.toString("hex");
}
export async function requireAdministrator() {
  requireOwner(await isAdministrator());
}
