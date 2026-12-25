import { lt, sql } from "drizzle-orm";
import type { db as appDb } from "@/db";
import { signInAttempts } from "../../drizzle/schema";

export const COMMENT_PER_IP_LIMIT = 5;
export const COMMENT_PER_IP_WINDOW_MS = 15 * 60 * 1000;
export const COMMENT_GLOBAL_KEY = "comment-global";
export const COMMENT_GLOBAL_LIMIT = 50;
export const COMMENT_GLOBAL_WINDOW_MS = 60 * 60 * 1000;
export const COMMENT_RATE_LIMIT_ERROR =
  "Has enviado demasiados comentarios. Intenta de nuevo en unos minutos.";

export type RateLimitDb = Pick<typeof appDb, "insert">;

export type RateLimitBucket = {
  key: string;
  limit: number;
  windowMs: number;
  now?: Date | undefined;
};

export function buildAtomicRateLimitQuery(
  database: RateLimitDb,
  { key, limit, windowMs, now = new Date() }: RateLimitBucket,
) {
  const windowCutoff = new Date(now.getTime() - windowMs);
  const windowExpired = lt(signInAttempts.window_start, windowCutoff);

  return database
    .insert(signInAttempts)
    .values({ key, attempts: 1, window_start: now })
    .onConflictDoUpdate({
      target: signInAttempts.key,
      set: {
        attempts: sql`CASE WHEN ${windowExpired} THEN 1 ELSE ${signInAttempts.attempts} + 1 END`,
        window_start: sql`CASE WHEN ${windowExpired} THEN ${now.toISOString()}::timestamptz ELSE ${signInAttempts.window_start} END`,
      },
      setWhere: sql`(${windowExpired}) OR (${lt(signInAttempts.attempts, limit)})`,
    })
    .returning({ attempts: signInAttempts.attempts });
}

export async function consumeRateLimitBucket(
  database: RateLimitDb,
  bucket: RateLimitBucket,
): Promise<boolean> {
  const [row] = await buildAtomicRateLimitQuery(database, bucket);
  return row !== undefined;
}

export async function enforceCommentRateLimit(
  database: RateLimitDb,
  ip: string,
  now: Date = new Date(),
): Promise<void> {
  const buckets: RateLimitBucket[] = [
    {
      key: `comment:${ip}`,
      limit: COMMENT_PER_IP_LIMIT,
      windowMs: COMMENT_PER_IP_WINDOW_MS,
      now,
    },
    {
      key: COMMENT_GLOBAL_KEY,
      limit: COMMENT_GLOBAL_LIMIT,
      windowMs: COMMENT_GLOBAL_WINDOW_MS,
      now,
    },
  ];

  for (const bucket of buckets) {
    const allowed = await consumeRateLimitBucket(database, bucket);
    if (!allowed) {
      throw new Error(COMMENT_RATE_LIMIT_ERROR);
    }
  }
}
