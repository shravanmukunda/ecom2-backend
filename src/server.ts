import "dotenv/config";
import { app } from "app";
import { bootstrapScheduledJobs } from "queues/index";

// Side-effect imports: start all workers
import "workers/email.worker";
import "workers/inventory.worker";
import "workers/analytics.worker";
import "workers/cleanup.worker";

const PORT = process.env.PORT ? Number(process.env.PORT) : 8000;

app.listen(PORT, async () => {
  console.log(`Server running on port ${PORT}`);
  await bootstrapScheduledJobs();
  console.log("[Jobs] All scheduled jobs bootstrapped");
});
