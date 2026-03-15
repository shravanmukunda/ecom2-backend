// ─── Email Queue ──────────────────────────────────────────────────────────────

export interface OrderConfirmationJobData {
  orderId: string;
  userId: string;
  email: string | null;
}

export interface CheckoutPendingJobData {
  orderId: string;
  userId: string;
  email: string | null;
}

export interface AbandonedCartReminderJobData {
  userId: string;
  email: string;
  cartId: string;
  itemCount: number;
}

export type EmailJobData =
  | OrderConfirmationJobData
  | CheckoutPendingJobData
  | AbandonedCartReminderJobData;

export type EmailJobName =
  | "order_confirmation"
  | "checkout_pending"
  | "abandoned_cart_reminder";

// ─── Inventory Queue ──────────────────────────────────────────────────────────

export interface ReservationExpirySweepJobData {
  triggeredAt: string;
}

export type InventoryJobData = ReservationExpirySweepJobData;

export type InventoryJobName = "reservation_expiry_sweep";

// ─── Analytics Queue ──────────────────────────────────────────────────────────

export interface InventoryAnalyticsJobData {
  orderId: string;
  userId: string;
  items: { productId: string; quantity: number }[];
  createdAt: string;
}

export interface DailyAnalyticsAggregationJobData {
  date: string;
}

export type AnalyticsJobData =
  | InventoryAnalyticsJobData
  | DailyAnalyticsAggregationJobData;

export type AnalyticsJobName =
  | "inventory_analytics"
  | "daily_analytics_aggregation";

// ─── Cleanup Queue ────────────────────────────────────────────────────────────

export interface AbandonedCartCleanupJobData {
  triggeredAt: string;
}

export type CleanupJobData = AbandonedCartCleanupJobData;

export type CleanupJobName = "abandoned_cart_cleanup";
