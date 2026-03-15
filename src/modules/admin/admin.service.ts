import { OrderStatus, Role } from "@prisma/client";
import { invalidateCacheByPattern } from "utils/cache";
import { assertValidTransition } from "utils/orderStateMachine";
import {
  dbAddProductImage,
  dbCreateProduct,
  dbCreateVariant,
  dbDeleteProduct,
  dbDeleteProductImage,
  dbDeleteVariant,
  dbGetDashboardAnalytics,
  dbGetOrder,
  dbGetOrderTimeline,
  dbGetProduct,
  dbGetRevenueTrend,
  dbGetSalesTrend,
  dbGetTopProducts,
  dbGetUser,
  dbGetUserActivity,
  dbListOrders,
  dbListProducts,
  dbListUsers,
  dbReorderProductImages,
  dbSetUserRole,
  dbUpdateOrderStatus,
  dbUpdateProduct,
  dbUpdateUserStatus,
  dbUpdateVariant
} from "modules/admin/admin.repository";

const PRODUCTS_CACHE_PATTERN = "products:page:*";

async function invalidateProductCache() {
  await invalidateCacheByPattern(PRODUCTS_CACHE_PATTERN);
}

// ─── Products ──────────────────────────────────────────────────────────────────

export async function adminCreateProduct(data: {
  name: string;
  description?: string;
  price: number;
  stock: number;
}) {
  const product = await dbCreateProduct(data);
  await invalidateProductCache();
  return product;
}

export async function adminUpdateProduct(
  id: string,
  data: { name?: string; description?: string; price?: number; stock?: number }
) {
  const product = await dbUpdateProduct(id, data);
  await invalidateProductCache();
  return product;
}

export async function adminDeleteProduct(id: string) {
  await dbDeleteProduct(id);
  await invalidateProductCache();
}

export async function adminListProducts(page: number, pageSize: number) {
  const { items, total } = await dbListProducts(page, pageSize);
  return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

export async function adminGetProduct(id: string) {
  return dbGetProduct(id);
}

// ─── Product Variants ─────────────────────────────────────────────────────────

export async function adminCreateVariant(data: {
  productId: string;
  name: string;
  sku: string;
  price: number;
  stock: number;
}) {
  const variant = await dbCreateVariant(data);
  await invalidateProductCache();
  return variant;
}

export async function adminUpdateVariant(
  id: string,
  data: { name?: string; price?: number; stock?: number }
) {
  const variant = await dbUpdateVariant(id, data);
  await invalidateProductCache();
  return variant;
}

export async function adminDeleteVariant(id: string) {
  await dbDeleteVariant(id);
  await invalidateProductCache();
}

// ─── Product Images ───────────────────────────────────────────────────────────

export async function adminAddProductImage(data: {
  productId: string;
  url: string;
  altText?: string;
  position?: number;
}) {
  return dbAddProductImage(data);
}

export async function adminDeleteProductImage(id: string) {
  await dbDeleteProductImage(id);
}

export async function adminReorderProductImages(
  images: { id: string; position: number }[]
) {
  await dbReorderProductImages(images);
}

// ─── Orders ───────────────────────────────────────────────────────────────────

export async function adminListOrders(page: number, pageSize: number) {
  const { items, total } = await dbListOrders(page, pageSize);
  return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

export async function adminGetOrder(id: string) {
  return dbGetOrder(id);
}

export async function adminUpdateOrderStatus(
  id: string,
  status: OrderStatus,
  note?: string
) {
  const order = await dbGetOrder(id);

  if (!order) {
    throw Object.assign(new Error("Order not found"), { statusCode: 404 });
  }

  assertValidTransition(order.status, status);

  return dbUpdateOrderStatus(id, status, note);
}

export async function adminGetOrderTimeline(orderId: string) {
  return dbGetOrderTimeline(orderId);
}

// ─── Users ────────────────────────────────────────────────────────────────────

export async function adminListUsers(page: number, pageSize: number) {
  const { items, total } = await dbListUsers(page, pageSize);
  return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

export async function adminGetUser(id: string) {
  return dbGetUser(id);
}

export async function adminUpdateUserStatus(id: string, isActive: boolean) {
  return dbUpdateUserStatus(id, isActive);
}

export async function adminGetUserActivity(userId: string, days: number) {
  return dbGetUserActivity(userId, days);
}

export async function adminSetUserRole(id: string, role: Role) {
  return dbSetUserRole(id, role);
}

// ─── Analytics ────────────────────────────────────────────────────────────────

export async function adminGetDashboard() {
  return dbGetDashboardAnalytics();
}

export async function adminGetRevenueTrend(days: number) {
  return dbGetRevenueTrend(days);
}

export async function adminGetSalesTrend(days: number) {
  return dbGetSalesTrend(days);
}

export async function adminGetTopProducts(limit: number) {
  return dbGetTopProducts(limit);
}
