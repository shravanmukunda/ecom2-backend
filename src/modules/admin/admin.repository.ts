import { OrderStatus, Role } from "@prisma/client";
import { prisma } from "config/prisma";

// ─── Products ──────────────────────────────────────────────────────────────────

export async function dbCreateProduct(data: {
  name: string;
  description?: string;
  price: number;
  stock: number;
}) {
  return prisma.product.create({
    data,
    include: { variants: true, images: true }
  });
}

export async function dbUpdateProduct(
  id: string,
  data: { name?: string; description?: string; price?: number; stock?: number }
) {
  return prisma.product.update({
    where: { id },
    data,
    include: { variants: true, images: true }
  });
}

export async function dbDeleteProduct(id: string) {
  await prisma.product.delete({ where: { id } });
}

export async function dbListProducts(page: number, pageSize: number) {
  const skip = (page - 1) * pageSize;

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      include: {
        variants: true,
        images: { orderBy: { position: "asc" } }
      }
    }),
    prisma.product.count()
  ]);

  return { items, total };
}

export async function dbGetProduct(id: string) {
  return prisma.product.findUnique({
    where: { id },
    include: {
      variants: true,
      images: { orderBy: { position: "asc" } }
    }
  });
}

// ─── Product Variants ─────────────────────────────────────────────────────────

export async function dbCreateVariant(data: {
  productId: string;
  name: string;
  sku: string;
  price: number;
  stock: number;
}) {
  return prisma.productVariant.create({ data });
}

export async function dbUpdateVariant(
  id: string,
  data: { name?: string; price?: number; stock?: number }
) {
  return prisma.productVariant.update({ where: { id }, data });
}

export async function dbDeleteVariant(id: string) {
  await prisma.productVariant.delete({ where: { id } });
}

// ─── Product Images ───────────────────────────────────────────────────────────

export async function dbAddProductImage(data: {
  productId: string;
  url: string;
  altText?: string;
  position?: number;
}) {
  return prisma.productImage.create({ data });
}

export async function dbDeleteProductImage(id: string) {
  await prisma.productImage.delete({ where: { id } });
}

export async function dbReorderProductImages(
  images: { id: string; position: number }[]
) {
  await prisma.$transaction(
    images.map((img) =>
      prisma.productImage.update({
        where: { id: img.id },
        data: { position: img.position }
      })
    )
  );
}

// ─── Orders ───────────────────────────────────────────────────────────────────

export async function dbListOrders(page: number, pageSize: number) {
  const skip = (page - 1) * pageSize;

  const [items, total] = await Promise.all([
    prisma.order.findMany({
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { id: true, email: true } },
        items: true,
        payment: { select: { status: true, amount: true } }
      }
    }),
    prisma.order.count()
  ]);

  return { items, total };
}

export async function dbGetOrder(id: string) {
  return prisma.order.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, email: true, role: true } },
      items: true,
      payment: true,
      timeline: { orderBy: { createdAt: "asc" } }
    }
  });
}

export async function dbUpdateOrderStatus(
  id: string,
  status: OrderStatus,
  note?: string
) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.update({
      where: { id },
      data: { status }
    });

    const timelineData: { orderId: string; status: OrderStatus; note?: string } = { orderId: id, status };
    if (note !== undefined) timelineData.note = note;
    await tx.orderTimeline.create({ data: timelineData });

    return order;
  });
}

export async function dbGetOrderTimeline(orderId: string) {
  return prisma.orderTimeline.findMany({
    where: { orderId },
    orderBy: { createdAt: "asc" }
  });
}

// ─── Users ────────────────────────────────────────────────────────────────────

export async function dbListUsers(page: number, pageSize: number) {
  const skip = (page - 1) * pageSize;

  const [items, total] = await Promise.all([
    prisma.user.findMany({
      skip,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        role: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        _count: { select: { orders: true } }
      }
    }),
    prisma.user.count()
  ]);

  return { items, total };
}

export async function dbGetUser(id: string) {
  return prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      role: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
      orders: {
        orderBy: { createdAt: "desc" },
        include: {
          items: true,
          payment: { select: { status: true, amount: true } }
        }
      }
    }
  });
}

export async function dbUpdateUserStatus(id: string, isActive: boolean) {
  return prisma.user.update({
    where: { id },
    data: { isActive },
    select: { id: true, email: true, role: true, isActive: true }
  });
}

export async function dbGetUserActivity(
  userId: string,
  days: number
) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [orders, cartItems] = await Promise.all([
    prisma.order.findMany({
      where: { userId, createdAt: { gte: since } },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        status: true,
        createdAt: true,
        payment: { select: { amount: true, status: true } }
      }
    }),
    prisma.cartItem.findMany({
      where: { cart: { userId } },
      include: { cart: { select: { updatedAt: true } } }
    })
  ]);

  return { orders, cartItems };
}

// ─── Analytics ────────────────────────────────────────────────────────────────

export async function dbGetDashboardAnalytics() {
  const [
    totalUsers,
    activeUsers,
    totalOrders,
    paidOrders,
    revenueResult,
    topSellingProducts,
    ordersByStatus
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { isActive: true } }),
    prisma.order.count(),
    prisma.order.count({ where: { status: "PAID" } }),
    prisma.payment.aggregate({
      _sum: { amount: true },
      where: { status: "CAPTURED" }
    }),
    prisma.orderItem.groupBy({
      by: ["productId"],
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5
    }),
    prisma.order.groupBy({
      by: ["status"],
      _count: { id: true }
    })
  ]);

  const productIds = topSellingProducts.map((r) => r.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    select: { id: true, name: true, price: true }
  });
  const productMap = new Map(products.map((p) => [p.id, p]));

  const conversionRate =
    totalOrders > 0
      ? Math.round((paidOrders / totalOrders) * 100 * 100) / 100
      : 0;

  return {
    users: { total: totalUsers, active: activeUsers },
    orders: {
      total: totalOrders,
      paid: paidOrders,
      conversionRate,
      byStatus: Object.fromEntries(
        ordersByStatus.map((s) => [s.status, s._count.id])
      )
    },
    revenue: { total: revenueResult._sum.amount ?? 0 },
    topSellingProducts: topSellingProducts.map((r) => ({
      productId: r.productId,
      name: productMap.get(r.productId)?.name ?? "Unknown",
      price: productMap.get(r.productId)?.price ?? 0,
      totalSold: r._sum.quantity ?? 0
    }))
  };
}

export async function dbGetRevenueTrend(days: number) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const payments = await prisma.payment.findMany({
    where: { status: "CAPTURED", createdAt: { gte: since } },
    select: { amount: true, createdAt: true },
    orderBy: { createdAt: "asc" }
  });

  // Group by date
  const byDate = new Map<string, number>();
  for (const p of payments) {
    const date = p.createdAt.toISOString().slice(0, 10);
    byDate.set(date, (byDate.get(date) ?? 0) + p.amount);
  }

  return Array.from(byDate.entries()).map(([date, revenue]) => ({
    date,
    revenue
  }));
}

export async function dbGetSalesTrend(days: number) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const orders = await prisma.order.findMany({
    where: { createdAt: { gte: since } },
    select: { createdAt: true, status: true },
    orderBy: { createdAt: "asc" }
  });

  const byDate = new Map<string, { total: number; paid: number }>();
  for (const o of orders) {
    const date = o.createdAt.toISOString().slice(0, 10);
    const existing = byDate.get(date) ?? { total: 0, paid: 0 };
    existing.total += 1;
    if (o.status === "PAID" || o.status === "DELIVERED") existing.paid += 1;
    byDate.set(date, existing);
  }

  return Array.from(byDate.entries()).map(([date, data]) => ({
    date,
    totalOrders: data.total,
    paidOrders: data.paid,
    conversionRate:
      data.total > 0
        ? Math.round((data.paid / data.total) * 100 * 100) / 100
        : 0
  }));
}

export async function dbGetTopProducts(limit: number) {
  const topItems = await prisma.orderItem.groupBy({
    by: ["productId"],
    _sum: { quantity: true },
    _count: { orderId: true },
    orderBy: { _sum: { quantity: "desc" } },
    take: limit
  });

  const productIds = topItems.map((r) => r.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
    select: { id: true, name: true, price: true, stock: true }
  });
  const productMap = new Map(products.map((p) => [p.id, p]));

  return topItems.map((r) => ({
    productId: r.productId,
    name: productMap.get(r.productId)?.name ?? "Unknown",
    price: productMap.get(r.productId)?.price ?? 0,
    stock: productMap.get(r.productId)?.stock ?? 0,
    totalSold: r._sum.quantity ?? 0,
    totalOrders: r._count.orderId,
    revenue: (productMap.get(r.productId)?.price ?? 0) * (r._sum.quantity ?? 0)
  }));
}

export async function dbSetUserRole(id: string, role: Role) {
  return prisma.user.update({
    where: { id },
    data: { role },
    select: { id: true, email: true, role: true }
  });
}
