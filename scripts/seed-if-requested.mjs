/**
 * Runs the database seed during a Vercel build only when RUN_SEED is set to a
 * truthy value (true / 1 / yes / on, any case). The seed is non-destructive:
 * it adds missing content and never overwrites admin edits.
 */
import { execSync } from "node:child_process";

const raw = process.env.RUN_SEED;
const wanted = typeof raw === "string" && ["true", "1", "yes", "on"].includes(raw.trim().replace(/^["']|["']$/g, "").toLowerCase());

if (wanted) {
  console.log("RUN_SEED is on: running database seed…");
  execSync("npx prisma db seed", { stdio: "inherit" });
} else {
  console.log(raw === undefined ? "RUN_SEED is not set: skipping database seed." : `RUN_SEED is set to ${JSON.stringify(raw)}, which is not a truthy value: skipping database seed.`);
}
