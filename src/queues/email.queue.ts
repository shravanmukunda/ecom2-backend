import { Queue } from "bullmq";

export const emailQueue = new Queue("emailQueue", {
 connection: {
   host: process.env.REDIS_HOST ?? "localhost",
   port: Number(process.env.REDIS_PORT ?? 6379)
 }
});