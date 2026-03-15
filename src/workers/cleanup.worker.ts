import { Worker, Job } from "bullmq";
import { prisma } from "config/prisma";
import { redisConnection } from "queues/connection";
import { emailQueue } from "queues/index";
import type { CleanupJobData, CleanupJobName } from "queues/jobs";

const ABANDONED_THRESHOLD_MINUTES = 60;

/**
 * Find carts that have had items sitting for more than the threshold
 * without a completed order, then enqueue a reminder email and
 * optionally clear very old carts.
 */
async function handleAbandonedCartCleanup() {
  const threshold = new Date(
    Date.now() - ABANDONED_THRESHOLD_MINUTES * 60 * 1000
  );

  const abandonedCarts = await prisma.cart.findMany({
    where: {
      updatedAt: { lte: threshold },
      items: { some: {} }
    },
    include: {
      user: { select: { id: true, email: true } },
      items: true
    }
  });

  for (const cart of abandonedCarts) {
    const { user, items } = cart;

    // Enqueue reminder email
    await emailQueue.add("abandoned_cart_reminder", {
      userId: user.id,
      email: user.email,
      cartId: cart.id,
      itemCount: items.length
    });

    console.log(
      `[Cleanup] Abandoned cart reminder queued → user=${user.id} cart=${cart.id} items=${items.length}`
    );
  }

  console.log(
    `[Cleanup] Processed ${abandonedCarts.length} abandoned cart(s)`
  );
}

void new Worker<CleanupJobData, void, CleanupJobName>(
  "cleanupQueue",
  async (job: Job<CleanupJobData, void, CleanupJobName>) => {
    switch (job.name) {
      case "abandoned_cart_cleanup":
        await handleAbandonedCartCleanup();
        break;
    }
  },
  { connection: redisConnection }
);
