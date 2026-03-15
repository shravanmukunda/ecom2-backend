import { redis } from "config/redis";

const IDEMPOTENCY_PREFIX = "idempotency:";
const IDEMPOTENCY_TTL_SECONDS = 60 * 60 * 24; // 24 hours

export interface CachedResponse {
  statusCode: number;
  body: unknown;
}

function idempotencyKey(key: string): string {
  return `${IDEMPOTENCY_PREFIX}${key}`;
}

/**
 * Look up a previously stored response for this idempotency key.
 * Returns null if no prior response exists.
 */
export async function getCachedResponse(
  key: string
): Promise<CachedResponse | null> {
  const raw = await redis.get(idempotencyKey(key));

  if (!raw) return null;

  return JSON.parse(raw) as CachedResponse;
}

/**
 * Persist the response body + status so future duplicate requests return it.
 * TTL is 24 hours.
 */
export async function setCachedResponse(
  key: string,
  response: CachedResponse
): Promise<void> {
  await redis.setex(
    idempotencyKey(key),
    IDEMPOTENCY_TTL_SECONDS,
    JSON.stringify(response)
  );
}
