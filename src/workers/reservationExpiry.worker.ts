import { Worker } from "bullmq";
import { releaseExpiredReservations } from "utils/reservation";

const connection = {
  host: process.env.REDIS_HOST ?? "localhost",
  port: Number(process.env.REDIS_PORT ?? 6379)
};

void new Worker(
  "reservationExpiryQueue",
  async (job) => {
    if (job.name === "sweep_expired_reservations") {
      const count = await releaseExpiredReservations();

      if (count > 0) {
        console.log(`[ReservationExpiry] Released ${count} expired reservation(s)`);
      }
    }
  },
  { connection }
);
