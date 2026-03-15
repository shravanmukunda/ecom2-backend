import { Prisma } from "@prisma/client";
import { prisma } from "config/prisma";

export const RESERVATION_TTL_MINUTES = 10;

export interface ReservationItem {
  productId: string;
  quantity: number;
}

/**
 * Reserve inventory for a list of items inside an existing Prisma transaction.
 * Validates stock availability against (current stock - already reserved qty)
 * and creates InventoryReservation rows — does NOT decrement Product.stock.
 */
export async function reserveInventory(
  tx: Prisma.TransactionClient,
  orderId: string,
  items: ReservationItem[]
): Promise<void> {
  const productIds = items.map((i) => i.productId);
  const expiresAt = new Date(Date.now() + RESERVATION_TTL_MINUTES * 60 * 1000);

  // Load current stock for all products
  const products = await tx.product.findMany({
    where: { id: { in: productIds } }
  });
  const stockMap = new Map(products.map((p) => [p.id, p.stock]));

  // Load already-active reservations for these products (not yet expired)
  const activeReservations = await tx.inventoryReservation.findMany({
    where: {
      productId: { in: productIds },
      expiresAt: { gt: new Date() }
    }
  });

  // Sum reserved quantities per product
  const reservedMap = new Map<string, number>();
  for (const r of activeReservations) {
    reservedMap.set(r.productId, (reservedMap.get(r.productId) ?? 0) + r.quantity);
  }

  // Validate available stock = stock - reserved
  for (const item of items) {
    const stock = stockMap.get(item.productId) ?? 0;
    const reserved = reservedMap.get(item.productId) ?? 0;
    const available = stock - reserved;

    if (available < item.quantity) {
      const name = products.find((p) => p.id === item.productId)?.name ?? item.productId;
      throw Object.assign(
        new Error(`Insufficient available stock for: ${name} (available: ${available})`),
        { statusCode: 409 }
      );
    }
  }

  // Create reservation rows
  await tx.inventoryReservation.createMany({
    data: items.map((item) => ({
      productId: item.productId,
      orderId,
      quantity: item.quantity,
      expiresAt
    }))
  });
}

/**
 * Confirm reservations for an order:
 * - Decrements Product.stock by the reserved quantities.
 * - Deletes the reservation rows.
 * Must be called when payment succeeds.
 */
export async function confirmReservation(orderId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const reservations = await tx.inventoryReservation.findMany({
      where: { orderId }
    });

    if (reservations.length === 0) return;

    for (const reservation of reservations) {
      await tx.product.update({
        where: { id: reservation.productId },
        data: { stock: { decrement: reservation.quantity } }
      });
    }

    await tx.inventoryReservation.deleteMany({ where: { orderId } });
  });
}

/**
 * Release reservations for an order without touching stock.
 * Must be called when payment fails or reservation expires.
 */
export async function releaseReservation(orderId: string): Promise<void> {
  await prisma.inventoryReservation.deleteMany({ where: { orderId } });
}

/**
 * Release all expired reservations across all orders.
 * Called by the expiry worker on a schedule.
 * Returns the number of expired reservations cleared.
 */
export async function releaseExpiredReservations(): Promise<number> {
  const result = await prisma.inventoryReservation.deleteMany({
    where: { expiresAt: { lte: new Date() } }
  });
  return result.count;
}
