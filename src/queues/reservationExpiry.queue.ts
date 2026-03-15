import { Queue } from "bullmq";

const connection = {
  host: process.env.REDIS_HOST ?? "localhost",
  port: Number(process.env.REDIS_PORT ?? 6379)
};

export const reservationExpiryQueue = new Queue("reservationExpiryQueue", {
  connection
});

/**
 * Schedule a repeating job that sweeps expired reservations every minute.
 * Call this once at application startup.
 */
export async function scheduleReservationExpirySweep() {
  await reservationExpiryQueue.add(
    "sweep_expired_reservations",
    {},
    {
      repeat: { every: 60_000 },
      jobId: "reservation-expiry-sweep"
    }
  );
}
