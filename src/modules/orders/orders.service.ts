import { prisma } from "config/prisma";
import { analyticsQueue, emailQueue } from "queues/index";
import {
  acquireProductLocks,
  releaseProductLocks
} from "utils/inventoryLock";

export interface OrderItemInput {
  productId: string;
  quantity: number;
}

export async function createOrderForUser(
  userId: string,
  items: OrderItemInput[]
) {
  if (items.length === 0) {
    throw new Error("Order must contain at least one item");
  }

  // Sort productIds for consistent lock ordering to prevent deadlocks
  const productIds = [...new Set(items.map((i) => i.productId))].sort();

  // Acquire distributed Redis locks for all products before touching DB
  const locks = await acquireProductLocks(productIds);

  let order;
  try {
    order = await prisma.$transaction(async (tx) => {
      // Re-read stock inside the transaction while locks are held
      const products = await tx.product.findMany({
        where: { id: { in: productIds } }
      });

      const productsById = new Map(products.map((p) => [p.id, p]));

      for (const item of items) {
        const product = productsById.get(item.productId);
        if (!product) {
          throw new Error(`Product not found: ${item.productId}`);
        }
        if (item.quantity <= 0) {
          throw new Error("Quantity must be positive");
        }
        if (product.stock < item.quantity) {
          throw new Error(`Insufficient stock for product: ${product.name}`);
        }
      }

      // Create order
      const order = await tx.order.create({
        data: { userId }
      });

      // Create order items and decrement stock
      for (const item of items) {
        await tx.orderItem.create({
          data: {
            orderId: order.id,
            productId: item.productId,
            quantity: item.quantity
          }
        });

        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } }
        });
      }

      return tx.order.findUnique({
        where: { id: order.id },
        include: {
          items: true,
          user: { select: { email: true } }
        }
      });
    });
  } finally {
    // Always release locks, even if the transaction fails
    await releaseProductLocks(locks);
  }

  if (!order) {
    throw new Error("Failed to create order");
  }

  await Promise.all([
    emailQueue.add("order_confirmation", {
      orderId: order.id,
      userId,
      email: order.user?.email ?? null
    }),
    analyticsQueue.add("inventory_analytics", {
      orderId: order.id,
      userId,
      items: order.items.map((i) => ({
        productId: i.productId,
        quantity: i.quantity
      })),
      createdAt: order.createdAt.toISOString()
    })
  ]);

  return order;
}

export async function listOrdersForUser(userId: string) {
  return prisma.order.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    include: { items: true }
  });
}
