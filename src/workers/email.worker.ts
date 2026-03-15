import { Worker, Job } from "bullmq";
import { redisConnection } from "queues/connection";
import type {
  AbandonedCartReminderJobData,
  CheckoutPendingJobData,
  EmailJobData,
  EmailJobName,
  OrderConfirmationJobData
} from "queues/jobs";

function handleOrderConfirmation(data: OrderConfirmationJobData) {
  // Integrate with email provider (SendGrid, SES, etc.)
  console.log(
    `[Email] Order confirmation → order=${data.orderId} to=${data.email}`
  );
}

function handleCheckoutPending(data: CheckoutPendingJobData) {
  console.log(
    `[Email] Checkout pending payment → order=${data.orderId} to=${data.email}`
  );
}

function handleAbandonedCartReminder(data: AbandonedCartReminderJobData) {
  console.log(
    `[Email] Abandoned cart reminder → user=${data.userId} cart=${data.cartId} items=${data.itemCount} to=${data.email}`
  );
}

void new Worker<EmailJobData, void, EmailJobName>(
  "emailQueue",
  async (job: Job<EmailJobData, void, EmailJobName>) => {
    switch (job.name) {
      case "order_confirmation":
        handleOrderConfirmation(job.data as OrderConfirmationJobData);
        break;
      case "checkout_pending":
        handleCheckoutPending(job.data as CheckoutPendingJobData);
        break;
      case "abandoned_cart_reminder":
        handleAbandonedCartReminder(job.data as AbandonedCartReminderJobData);
        break;
    }
  },
  { connection: redisConnection }
);
