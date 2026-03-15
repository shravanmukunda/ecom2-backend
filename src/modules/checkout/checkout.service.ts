import { OrderStatus } from "@prisma/client";
import { prisma } from "config/prisma";
import { emailQueue } from "queues/index";
import {
  acquireProductLocks,
  releaseProductLocks
} from "utils/inventoryLock";
import { reserveInventory } from "utils/reservation";

export interface CheckoutResult {
  orderId: string;
  userId: string;
  status: OrderStatus;
  items: {
    productId: string;
    quantity: number;
  }[];
  createdAt: Date;
}

export async function checkout(userId: string): Promise<CheckoutResult> {
  // ── STEP 1: Validate cart ───────────────────────────────────────────────
  const cart = await prisma.cart.findUnique({
    where: { userId },
    include: { items: true }
  });

  if (!cart || cart.items.length === 0) {
    throw Object.assign(new Error("Cart is empty"), { statusCode: 400 });
  }

  // Sort for consistent lock ordering (prevents deadlocks)
  const productIds = [...new Set(cart.items.map((i) => i.productId))].sort();

  // ── STEP 2: Acquire inventory locks ────────────────────────────────────
  const locks = await acquireProductLocks(productIds);

  let order: CheckoutResult;

  try {
    order = await prisma.$transaction(async (tx) => {
      // ── STEP 3: Create order with status PENDING_PAYMENT ───────────────
      const newOrder = await tx.order.create({
        data: {
          userId,
          status: OrderStatus.PENDING_PAYMENT
        }
      });

      // ── STEP 4: Create order items ────────────────────────────────────
      await tx.orderItem.createMany({
        data: cart.items.map((item) => ({
          orderId: newOrder.id,
          productId: item.productId,
          quantity: item.quantity
        }))
      });

      // ── STEP 5: Reserve inventory (validate + create reservations) ────
      // Stock is NOT decremented here — only reserved.
      // Decrement happens in payment.service when payment.captured fires.
      await reserveInventory(
        tx,
        newOrder.id,
        cart.items.map((i) => ({ productId: i.productId, quantity: i.quantity }))
      );

      // ── STEP 6: Clear the cart ────────────────────────────────────────
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

      const completed = await tx.order.findUnique({
        where: { id: newOrder.id },
        include: {
          items: true,
          user: { select: { email: true } }
        }
      });

      if (!completed) {
        throw new Error("Failed to retrieve created order");
      }

      // ── STEP 7: Notify user that checkout is pending payment ──────────
      await emailQueue.add("checkout_pending", {
        orderId: completed.id,
        userId,
        email: completed.user?.email ?? null
      });

      return {
        orderId: completed.id,
        userId: completed.userId,
        status: completed.status,
        items: completed.items.map((i) => ({
          productId: i.productId,
          quantity: i.quantity
        })),
        createdAt: completed.createdAt
      };
    });
  } finally {
    // ── STEP 8: Release inventory locks ───────────────────────────────────
    await releaseProductLocks(locks);
  }

  return order;
}
