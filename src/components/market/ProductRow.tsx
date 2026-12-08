import Link from "next/link";
import { formatCents } from "@/lib/money";
import type { MarketProduct } from "@/server/market/queries";
import { Sparkline } from "./Sparkline";
import { ChangeBadge } from "./ChangeBadge";

const CATEGORY_LABEL: Record<string, string> = {
  BOOSTER_PACK: "Booster pack", BLISTER: "Blister", TIN: "Tin", COLLECTION_BOX: "Collection box", ELITE_TRAINER_BOX: "Elite Trainer Box",
  BOOSTER_BUNDLE: "Booster bundle", PREMIUM_COLLECTION: "Premium collection", BOOSTER_BOX: "Booster box", JAPANESE_BOX: "Booster box (JP)", OTHER: "Product",
};

/** One quote line: ticker, name, sparkline, price, changes, wheel links. */
export function ProductRow({ p, rank }: { p: MarketProduct; rank: number }) {
  const up = p.change30d.percent === null ? null : p.change30d.percent >= 0;
  return (
    <li id={p.ticker} className="grid grid-cols-[2rem_1fr_auto] items-center gap-3 py-3 sm:grid-cols-[2rem_minmax(0,1fr)_8rem_7rem_6rem_6rem]">
      <span className="font-mono text-xs text-muted">#{rank}</span>
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-bold text-accent">{p.ticker}</span>
          <span className="truncate font-medium">{p.name}</span>
        </p>
        <p className="text-xs text-muted">
          {CATEGORY_LABEL[p.category] ?? p.category}
          {p.wheels.length > 0 && (
            <>
              {" · on "}
              {p.wheels.map((w, i) => (
                <span key={w.slug}>{i > 0 && ", "}<Link href={`/wheels/${w.slug}`} className="text-accent hover:underline">{w.name}</Link></span>
              ))}
            </>
          )}
        </p>
      </div>
      <div className="hidden sm:block"><Sparkline points={p.spark} up={up} /></div>
      <div className="text-right font-mono text-base font-semibold">{formatCents(p.valueCents, { compact: true })}</div>
      <div className="hidden text-right sm:block"><ChangeBadge change={p.change7d} label="7d" /></div>
      <div className="hidden text-right sm:block"><ChangeBadge change={p.change30d} label="30d" /></div>
      <div className="col-span-3 flex gap-2 sm:hidden"><ChangeBadge change={p.change7d} label="7d" /><ChangeBadge change={p.change30d} label="30d" /></div>
    </li>
  );
}
