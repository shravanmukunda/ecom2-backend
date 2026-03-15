import { redis } from "config/redis";
import crypto from "crypto";

const LOCK_TTL_MS = 5000;
const LOCK_PREFIX = "product:lock:";

function lockKey(productId: string) {
  return `${LOCK_PREFIX}${productId}`;
}

/**
 * Attempt to acquire a Redis distributed lock for a product.
 * Uses SET NX PX (set-if-not-exists with TTL) for atomicity.
 * Returns a token used to safely release the same lock, or null if lock is held.
 */
export async function acquireLock(
  productId: string
): Promise<string | null> {
  const token = crypto.randomUUID();
  const key = lockKey(productId);

  // SET key token PX ttl NX — atomic acquire
  const result = await redis.set(key, token, "PX", LOCK_TTL_MS, "NX");

  return result === "OK" ? token : null;
}

/**
 * Release a Redis lock only if the token matches (prevents releasing another caller's lock).
 * Uses a Lua script for atomic check-and-delete.
 */
export async function releaseLock(
  productId: string,
  token: string
): Promise<void> {
  const key = lockKey(productId);

  // Atomic: only delete if the value is still our token
  const script = `
    if redis.call("GET", KEYS[1]) == ARGV[1] then
      return redis.call("DEL", KEYS[1])
    else
      return 0
    end
  `;

  await redis.eval(script, 1, key, token);
}

/**
 * Acquire locks for multiple products, releasing all if any fails.
 * Returns a map of productId → token on success.
 * Throws if any lock cannot be acquired.
 */
export async function acquireProductLocks(
  productIds: string[]
): Promise<Map<string, string>> {
  const acquired = new Map<string, string>();

  for (const productId of productIds) {
    const token = await acquireLock(productId);

    if (!token) {
      // Release all already-acquired locks before throwing
      await releaseProductLocks(acquired);
      throw new LockConflictError(
        `Product currently being purchased, try again`
      );
    }

    acquired.set(productId, token);
  }

  return acquired;
}

export async function releaseProductLocks(
  locks: Map<string, string>
): Promise<void> {
  await Promise.all(
    [...locks.entries()].map(([productId, token]) =>
      releaseLock(productId, token)
    )
  );
}

export class LockConflictError extends Error {
  readonly statusCode = 409;

  constructor(message: string) {
    super(message);
    this.name = "LockConflictError";
  }
}
