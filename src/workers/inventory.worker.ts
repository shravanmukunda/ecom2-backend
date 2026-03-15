import { Worker, Job } from "bullmq";
import { redisConnection } from "queues/connection";
import type { InventoryJobData, InventoryJobName } from "queues/jobs";
import { releaseExpiredReservations } from "utils/reservation";

void new Worker<InventoryJobData, void, InventoryJobName>(
  "inventoryQueue",
  async (job: Job<InventoryJobData, void, InventoryJobName>) => {
    switch (job.name) {
      case "reservation_expiry_sweep": {
        const count = await releaseExpiredReservations();

        if (count > 0) {
          console.log(
            `[Inventory] Released ${count} expired reservation(s)`
          );
        }

        break;
      }
    }
  },
  { connection: redisConnection }
);
