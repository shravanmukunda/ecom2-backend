import { Worker, Job } from "bullmq";
import { redisConnection } from "queues/connection";
import type {
  AnalyticsJobData,
  AnalyticsJobName,
  DailyAnalyticsAggregationJobData,
  InventoryAnalyticsJobData
} from "queues/jobs";

function handleInventoryAnalytics(data: InventoryAnalyticsJobData) {
  // Push to analytics DB, data warehouse, or event stream.
  console.log(
    `[Analytics] Order ${data.orderId} by user ${data.userId} at ${data.createdAt}`
  );

  for (const item of data.items) {
    console.log(
      `[Analytics] Product ${item.productId} → qty sold: ${item.quantity}`
    );
  }
}

async function handleDailyAggregation(data: DailyAnalyticsAggregationJobData) {
  // Run heavy Prisma aggregation queries and persist daily summary.
  console.log(`[Analytics] Running daily aggregation for ${data.date}`);
}

void new Worker<AnalyticsJobData, void, AnalyticsJobName>(
  "analyticsQueue",
  async (job: Job<AnalyticsJobData, void, AnalyticsJobName>) => {
    switch (job.name) {
      case "inventory_analytics":
        handleInventoryAnalytics(job.data as InventoryAnalyticsJobData);
        break;
      case "daily_analytics_aggregation":
        await handleDailyAggregation(
          job.data as DailyAnalyticsAggregationJobData
        );
        break;
    }
  },
  { connection: redisConnection }
);
