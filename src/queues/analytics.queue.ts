import { Queue } from "bullmq";

export const analyticsQueue = new Queue("analyticsQueue", {
  connection: {
    host: process.env.REDIS_HOST ?? "localhost",
    port: Number(process.env.REDIS_PORT ?? 6379)
  }
});
