/**
 * Import or refresh cards, sealed products and prices from TCGCSV.
 *
 *   npx tsx scripts/sync-cards.ts            # register all sets, sync the 500 stalest
 *   npx tsx scripts/sync-cards.ts 23237      # sync one TCGplayer group id
 *   npx tsx scripts/sync-cards.ts --limit 10 # sync the 10 stalest sets
 *   npx tsx scripts/sync-cards.ts --limit 0  # only register new sets and prune junk
 * Takes several minutes for a full first import (~150 sets).
 */
import { syncGroup, syncStalestSets, syncStatus } from "../src/server/market/sync";
// Behind an HTTPS proxy, run with NODE_USE_ENV_PROXY=1 (Node >= 22.21) so fetch honours HTTPS_PROXY.
import { prisma } from "../src/server/db";

async function main() {
  const args = process.argv.slice(2);
  const limitIdx = args.indexOf("--limit");
  const limit = limitIdx >= 0 ? Number(args[limitIdx + 1]) : 500; // --limit 0 only registers/prunes sets
  const positional = args.filter((a, i) => i !== limitIdx + 1 || limitIdx < 0);
  const single = positional.find((a) => /^\d+$/.test(a) && a !== String(limit));
  const started = Date.now();
  if (single) {
    const r = await syncGroup(Number(single));
    console.log(`${r.setName}: ${r.cards} cards, ${r.sealed} sealed, ${r.priced} priced, ${r.changed} price points`);
  } else {
    const results = await syncStalestSets(limit);
    for (const r of results) console.log(`${r.setName.padEnd(40)} cards ${String(r.cards).padStart(4)} sealed ${String(r.sealed).padStart(3)} priced ${String(r.priced).padStart(4)} changed ${String(r.changed).padStart(4)}`);
    console.log(`synced ${results.length} sets in ${((Date.now() - started) / 1000).toFixed(0)}s`);
  }
  console.log("status:", await syncStatus());
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
