import { NextFunction, Request, Response } from "express";
import {
  createPaymentIntent,
  handleWebhookEvent
} from "modules/payments/payment.service";

type AuthedRequest = Request & { userId?: string };

export async function createPaymentIntentHandler(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
) {
  const userId = req.userId;

  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const { orderId } = req.body as { orderId?: string };

  if (!orderId || typeof orderId !== "string") {
    return res.status(400).json({ message: "orderId is required" });
  }

  try {
    const intent = await createPaymentIntent({ orderId, userId });
    res.status(201).json(intent);
  } catch (error) {
    next(error);
  }
}

/**
 * Webhook handler for Razorpay events.
 *
 * This route must receive the RAW request body (not parsed JSON) so the
 * HMAC signature can be verified against the exact bytes Razorpay sent.
 * express.raw() is applied per-route in payment.routes.ts.
 */
export async function webhookHandler(
  req: Request,
  res: Response,
  next: NextFunction
) {
  const signature = req.headers["x-razorpay-signature"];

  if (!signature || typeof signature !== "string") {
    return res
      .status(400)
      .json({ message: "Missing X-Razorpay-Signature header" });
  }

  const rawBody = (req.body as Buffer).toString("utf8");

  try {
    const result = await handleWebhookEvent(rawBody, signature);
    res.json(result);
  } catch (error) {
    next(error);
  }
}
