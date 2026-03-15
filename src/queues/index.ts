import { Queue } from "bullmq";
import { redisConnection } from "queues/connection";
import type {
  AnalyticsJobData,
  AnalyticsJobName,
  CleanupJobData,
  CleanupJobName,
  EmailJobData,
  EmailJobName,
  InventoryJobData,
  InventoryJobName
} from "queues/jobs";

// ─── Typed queues ─────────────────────────────────────────────────────────────

export const emailQueue = new Queue<EmailJobData, void, EmailJobName>(
  "emailQueue",
  { connection: redisConnection }
);

export const inventoryQueue = new Queue<
  InventoryJobData,
  void,
  InventoryJobName
>("inventoryQueue", { connection: redisConnection });

export const analyticsQueue = new Queue<
  AnalyticsJobData,
  void,
  AnalyticsJobName
>("analyticsQueue", { connection: redisConnection });

export const cleanupQueue = new Queue<CleanupJobData, void, CleanupJobName>(
  "cleanupQueue",
  { connection: redisConnection }
);

// ─── Recurring job schedulers ─────────────────────────────────────────────────

/**
 * Sweep expired inventory reservations every 60 seconds.
 */
export async function scheduleInventoryExpirySweep(): Promise<void> {
  await inventoryQueue.add(
    "reservation_expiry_sweep",
    { triggeredAt: new Date().toISOString() },
    {
      repeat: { every: 60_000 },
      jobId: "reservation-expiry-sweep"
    }
  );
}

/**
 * Scan for abandoned carts (idle > 1 hour) every 30 minutes.
 */
export async function scheduleAbandonedCartCleanup(): Promise<void> {
  await cleanupQueue.add(
    "abandoned_cart_cleanup",
    { triggeredAt: new Date().toISOString() },
    {
      repeat: { every: 30 * 60_000 },
      jobId: "abandoned-cart-cleanup"
    }
  );
}

/**
 * Run daily analytics aggregation at midnight (every 24 hours).
 */
export async function scheduleDailyAnalyticsAggregation(): Promise<void> {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  const msUntilMidnight = midnight.getTime() - now.getTime();

  await analyticsQueue.add(
    "daily_analytics_aggregation",
    { date: now.toISOString().slice(0, 10) },
    {
      repeat: { every: 24 * 60 * 60_000, immediately: false },
      delay: msUntilMidnight,
      jobId: "daily-analytics-aggregation"
    }
  );
}

/**
 * Bootstrap all recurring jobs. Call once at server startup.
 */
export async function bootstrapScheduledJobs(): Promise<void> {
  await Promise.all([
    scheduleInventoryExpirySweep(),
    scheduleAbandonedCartCleanup(),
    scheduleDailyAnalyticsAggregation()
  ]);
}
