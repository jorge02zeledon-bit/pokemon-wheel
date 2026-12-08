import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { config } from "@/server/config";
import { syncStalestSets, syncStatus } from "@/server/market/sync";
import { apiError } from "@/server/api";

export const maxDuration = 60;

/**
 * Card price refresh job. Syncs the stalest sets from TCGCSV (a few per call
 * so it fits a serverless time limit); run daily and it cycles through all
 * sets over a few days.
 *   GET/POST /api/jobs/sync-cards?limit=6   Authorization: Bearer <JOBS_SECRET>
 */
function authorized(req: Request): boolean {
  const secret = config.jobsSecret;
  if (!secret) return false;
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer /, "");
  const a = Buffer.from(token); const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function run(req: Request) {
  try {
    if (!authorized(req)) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    const limit = Math.min(Math.max(Number(new URL(req.url).searchParams.get("limit")) || 6, 1), 25);
    const results = await syncStalestSets(limit);
    return NextResponse.json({ ok: true, synced: results, status: await syncStatus(), ranAt: new Date().toISOString() });
  } catch (e) {
    return apiError(e);
  }
}
export const GET = run;
export const POST = run;
