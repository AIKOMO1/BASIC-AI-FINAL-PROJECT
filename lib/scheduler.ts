import cron from "node-cron";

let started = false;

export function startScheduler() {
  if (started) return;
  started = true;

  // Run every hour at minute 0
  cron.schedule("0 * * * *", async () => {
    try {
      const baseUrl = process.env.NEXTAUTH_URL ?? `http://localhost:${process.env.PORT ?? 3000}`;
      await fetch(`${baseUrl}/api/cron`, { method: "POST" });
      console.log("[scheduler] Cron job executed");
    } catch (err) {
      console.error("[scheduler] Cron job failed:", err);
    }
  });

  console.log("[scheduler] Started — runs every hour");
}
