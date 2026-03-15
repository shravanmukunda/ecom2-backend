import { redis } from "config/redis";

const DEFAULT_TTL_SECONDS = 60;

/**
 * Get a cached value by key.
 * Returns the parsed value, or null if missing / expired.
 */
export async function getCache<T>(key: string): Promise<T | null> {
  const raw = await redis.get(key);
  if (!raw) return null;
  return JSON.parse(raw) as T;
}

/**
 * Store a value in Redis with an optional TTL (default 60 s).
 */
export async function setCache<T>(
  key: string,
  value: T,
  ttlSeconds: number = DEFAULT_TTL_SECONDS
): Promise<void> {
  await redis.setex(key, ttlSeconds, JSON.stringify(value));
}

/**
 * Delete a single cache key.
 */
export async function deleteCache(key: string): Promise<void> {
  await redis.del(key);
}

/**
 * Delete all keys matching a glob pattern.
 * Uses SCAN to avoid blocking the Redis event loop on large keyspaces.
 *
 * Example: invalidateCacheByPattern("products:page:*")
 */
export async function invalidateCacheByPattern(pattern: string): Promise<void> {
  let cursor = "0";

  do {
    const [nextCursor, keys] = await redis.scan(
      cursor,
      "MATCH",
      pattern,
      "COUNT",
      100
    );
    cursor = nextCursor;

    if (keys.length > 0) {
      await redis.del(...keys);
    }
  } while (cursor !== "0");
}
