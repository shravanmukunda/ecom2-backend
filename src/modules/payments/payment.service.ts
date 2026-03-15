import { OrderStatus, PaymentStatus } from "@prisma/client";
import { prisma } from "config/prisma";
import { analyticsQueue, emailQueue } from "queues/index";
import { confirmReservation, releaseReservation } from "utils/reservation";
import { assertValidTransition } from "utils/orderStateMachine";
import crypto from "crypto";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CreatePaymentIntentInput {
  orderId: string;
  userId: string;
}

export interface PaymentIntentResult {
  paymentId: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
}

export interface RazorpayWebhookPayload {
  event: string;
  payload: {
    payment: {
      entity: {
        id: string;
        order_id: string;
        status: string;
        amount: number;
      };
    };
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Verify Razorpay webhook signature using HMAC-SHA256.
 * Razorpay sends: X-Razorpay-Signature header
 * Expected: HMAC(webhookSecret, rawBody)
 */
export function verifyWebhookSignature(
  rawBody: string,
  signature: string
): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET ?? "";
  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");
  return crypto.timingSafeEqual(
    Buffer.from(expected),
    Buffer.from(signature)
  );
}

// ─── Service functions ────────────────────────────────────────────────────────

/**
 * Create a payment intent for an existing order.
 *
 * In a real integration this calls Razorpay's Orders API:
 *   const razorpay = new Razorpay({ key_id, key_secret });
 *   const rpOrder = await razorpay.orders.create({ amount, currency, receipt });
 *
 * Here we simulate the response and store the payment record.
 */
export async function createPaymentIntent(
  input: CreatePaymentIntentInput
): Promise<PaymentIntentResult> {
  const { orderId, userId } = input;

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { items: true, payment: true }
  });

  if (!order) {
    throw Object.assign(new Error("Order not found"), { statusCode: 404 });
  }

  if (order.userId !== userId) {
    throw Object.assign(new Error("Forbidden"), { statusCode: 403 });
  }

  if (
    order.status !== OrderStatus.PENDING &&
    order.status !== OrderStatus.PENDING_PAYMENT
  ) {
    throw Object.assign(
      new Error(`Order is already ${order.status}`),
      { statusCode: 409 }
    );
  }

  if (order.payment) {
    throw Object.assign(
      new Error("Payment intent already exists for this order"),
      { statusCode: 409 }
    );
  }

  // Calculate amount from order items
  const productIds = order.items.map((i) => i.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } }
  });

  const priceMap = new Map(products.map((p) => [p.id, p.price]));
  const amount = order.items.reduce((sum, item) => {
    const price = priceMap.get(item.productId) ?? 0;
    return sum + price * item.quantity;
  }, 0);

  // ── Razorpay integration point ──────────────────────────────────────────
  // Replace this block with actual Razorpay API call:
  //
  //   import Razorpay from "razorpay";
  //   const rzp = new Razorpay({
  //     key_id: process.env.RAZORPAY_KEY_ID!,
  //     key_secret: process.env.RAZORPAY_KEY_SECRET!,
  //   });
  //   const rpOrder = await rzp.orders.create({
  //     amount: Math.round(amount * 100),   // paise
  //     currency: "INR",
  //     receipt: orderId,
  //   });
  //   const razorpayOrderId = rpOrder.id;
  //
  const razorpayOrderId = `rzp_order_${crypto.randomUUID()}`;

  const payment = await prisma.payment.create({
    data: {
      orderId,
      razorpayOrderId,
      amount,
      currency: "INR",
      status: PaymentStatus.CREATED
    }
  });

  return {
    paymentId: payment.id,
    razorpayOrderId: payment.razorpayOrderId,
    amount: payment.amount,
    currency: payment.currency,
    status: payment.status
  };
}

/**
 * Handle an incoming Razorpay webhook event.
 *
 * Supported events:
 *   payment.captured  → mark order PAID
 *   payment.failed    → mark order FAILED
 */
export async function handleWebhookEvent(
  rawBody: string,
  signature: string
): Promise<{ received: boolean }> {
  if (!verifyWebhookSignature(rawBody, signature)) {
    throw Object.assign(new Error("Invalid webhook signature"), {
      statusCode: 400
    });
  }

  const event = JSON.parse(rawBody) as RazorpayWebhookPayload;
  const { id: razorpayPaymentId, order_id: razorpayOrderId } =
    event.payload.payment.entity;

  const payment = await prisma.payment.findUnique({
    where: { razorpayOrderId }
  });

  if (!payment) {
    // Unknown order — acknowledge receipt so Razorpay stops retrying
    return { received: true };
  }

  if (event.event === "payment.captured") {
    const currentOrder = await prisma.order.findUnique({
      where: { id: payment.orderId },
      select: { status: true }
    });

    if (currentOrder) {
      assertValidTransition(currentOrder.status, OrderStatus.PAID);
    }

    // Confirm reservation: decrement stock + delete reservation rows
    await confirmReservation(payment.orderId);

    const updatedOrder = await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: PaymentStatus.CAPTURED, razorpayPaymentId }
      });

      return tx.order.update({
        where: { id: payment.orderId },
        data: { status: OrderStatus.PAID },
        include: {
          items: true,
          user: { select: { email: true } }
        }
      });
    });

    await Promise.all([
      emailQueue.add("order_confirmation", {
        orderId: updatedOrder.id,
        userId: updatedOrder.userId,
        email: updatedOrder.user?.email ?? null
      }),
      analyticsQueue.add("inventory_analytics", {
        orderId: updatedOrder.id,
        userId: updatedOrder.userId,
        items: updatedOrder.items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity
        })),
        createdAt: updatedOrder.updatedAt.toISOString()
      })
    ]);
  } else if (event.event === "payment.failed") {
    const currentOrder = await prisma.order.findUnique({
      where: { id: payment.orderId },
      select: { status: true }
    });

    if (currentOrder) {
      assertValidTransition(currentOrder.status, OrderStatus.FAILED);
    }

    // Release reservation: stock is untouched, just remove reservations
    await releaseReservation(payment.orderId);

    await prisma.$transaction([
      prisma.payment.update({
        where: { id: payment.id },
        data: { status: PaymentStatus.FAILED, razorpayPaymentId }
      }),
      prisma.order.update({
        where: { id: payment.orderId },
        data: { status: OrderStatus.FAILED }
      })
    ]);
  }

  return { received: true };
}
