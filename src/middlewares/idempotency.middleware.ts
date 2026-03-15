import { NextFunction, Request, Response } from "express";
import {
  getCachedResponse,
  setCachedResponse
} from "utils/idempotency";

/**
 * Idempotency middleware for mutating endpoints (POST).
 *
 * Flow:
 *   1. Read `Idempotency-Key` header.
 *   2. If key exists in Redis → return the cached response immediately.
 *   3. If not → let the request proceed, intercept the response,
 *      and store the result in Redis before sending.
 */
export async function idempotencyMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const idempotencyKey = req.headers["idempotency-key"];

  if (!idempotencyKey || typeof idempotencyKey !== "string") {
    return res
      .status(400)
      .json({ message: "Idempotency-Key header is required" });
  }

  try {
    const cached = await getCachedResponse(idempotencyKey);

    if (cached) {
      // Replay the previous response
      return res.status(cached.statusCode).json(cached.body);
    }

    // Intercept res.json to capture the outgoing response
    const originalJson = res.json.bind(res);

    res.json = (body: unknown) => {
      // Store only successful responses (2xx) to avoid caching errors
      if (res.statusCode >= 200 && res.statusCode < 300) {
        setCachedResponse(idempotencyKey, {
          statusCode: res.statusCode,
          body
        }).catch(console.error);
      }

      return originalJson(body);
    };

    next();
  } catch (error) {
    next(error);
  }
}
