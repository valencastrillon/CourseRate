import { createHash, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import {
  getRequestHeader,
  getRequestIP,
  setResponseHeader,
  useSession,
  type RequestHeaderName,
} from "@tanstack/react-start/server";
import { lt, sql } from "drizzle-orm";
import type { db as AppDb } from "@/db";
import { signInAttempts } from "../../drizzle/schema";
import { requireOwner } from "./personal-courses";

export const ADMIN_SIGN_IN_LIMIT = 5;
export const ADMIN_SIGN_IN_WINDOW_MS = 15 * 60 * 1000;

const TRUSTED_HEADER_NAME_PATTERN = /^[a-z0-9-]+$/;

export function normalizeValidIp(raw: string | undefined | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  if (lower.startsWith("::ffff:")) {
    const ipv4Candidate = trimmed.slice("::ffff:".length);
    if (isIP(ipv4Candidate) === 4) {
      return ipv4Candidate;
    }
  }

  const version = isIP(trimmed);
  if (version === 4) return trimmed;
  if (version === 6) return lower;
  return null;
}

export interface ClientIpSources {
  trustedHeaderName?: string | undefined;
  readHeader?: (name: RequestHeaderName) => string | undefined;
  readSocketIp?: () => string | undefined;
}

export function resolveClientIp(sources: ClientIpSources = {}): string | null {
  const configuredHeader = (sources.trustedHeaderName ?? process.env["TRUSTED_IP_HEADER"])
    ?.trim()
    .toLowerCase();

  if (configuredHeader && TRUSTED_HEADER_NAME_PATTERN.test(configuredHeader)) {
    const readHeader = sources.readHeader ?? getRequestHeader;
    const headerIp = normalizeValidIp(readHeader(configuredHeader as RequestHeaderName));
    if (headerIp) {
      return headerIp;
    }
  }

  const readSocketIp = sources.readSocketIp ?? (() => getRequestIP({ xForwardedFor: false }));
  return normalizeValidIp(readSocketIp());
}

export async function consumeSignInAttempt(
  database: Pick<typeof AppDb, "delete" | "insert">,
  key: string,
  now: Date = new Date(),
): Promise<boolean> {
  const windowCutoff = new Date(now.getTime() - ADMIN_SIGN_IN_WINDOW_MS);
  const windowCutoffIso = windowCutoff.toISOString();
  const nowIso = now.toISOString();

  await database.delete(signInAttempts).where(lt(signInAttempts.window_start, windowCutoff));

  const [attempt] = await database
    .insert(signInAttempts)
    .values({ key, attempts: 1, window_start: now })
    .onConflictDoUpdate({
      target: signInAttempts.key,
      set: {
        attempts: sql`CASE WHEN ${signInAttempts.window_start} < ${windowCutoffIso}::timestamptz THEN 1 ELSE LEAST(${signInAttempts.attempts} + 1, ${ADMIN_SIGN_IN_LIMIT + 1}) END`,
        window_start: sql`CASE WHEN ${signInAttempts.window_start} < ${windowCutoffIso}::timestamptz THEN ${nowIso}::timestamptz ELSE ${signInAttempts.window_start} END`,
      },
    })
    .returning({ attempts: signInAttempts.attempts });

  return (attempt?.attempts ?? ADMIN_SIGN_IN_LIMIT + 1) <= ADMIN_SIGN_IN_LIMIT;
}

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
