import { sql } from "drizzle-orm";
import { getRequestHeader } from "@tanstack/react-start/server";
import { db } from "@/db";
import { signInAttempts } from "../../drizzle/schema";

export interface RateLimitRule {
  key: string;
  limit: number;
  windowMs: number;
}

export function getClientIp(): string {
  const ip =
    getRequestHeader("cf-connecting-ip")?.trim() ||
    getRequestHeader("x-nf-client-connection-ip")?.trim();
  return ip && ip.length > 0 ? ip : "none";
}

export async function takeRateLimitAttempt({
  key,
  limit,
  windowMs,
}: RateLimitRule): Promise<boolean> {
  const windowSeconds = Math.max(1, Math.ceil(windowMs / 1000));
  const windowCutoff = sql`now() - (${windowSeconds} * interval '1 second')`;
  const [row] = await db
    .insert(signInAttempts)
    .values({ key, attempts: 1, window_start: sql`now()` })
    .onConflictDoUpdate({
      target: signInAttempts.key,
      set: {
        attempts: sql`CASE WHEN ${signInAttempts.window_start} < ${windowCutoff} THEN 1 ELSE ${signInAttempts.attempts} + 1 END`,
        window_start: sql`CASE WHEN ${signInAttempts.window_start} < ${windowCutoff} THEN now() ELSE ${signInAttempts.window_start} END`,
      },
    })
    .returning({ attempts: signInAttempts.attempts });
  return (row?.attempts ?? limit + 1) <= limit;
}

export async function checkRateLimits(rules: RateLimitRule[]): Promise<boolean> {
  for (const rule of rules) {
    const allowed = await takeRateLimitAttempt(rule);
    if (!allowed) return false;
  }
  return true;
}
