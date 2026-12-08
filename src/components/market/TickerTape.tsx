import Link from "next/link";
import { formatCents } from "@/lib/money";
import { formatPercent } from "@/lib/market";
import type { MarketProductWithSet } from "@/server/market/queries";

/** Scrolling quote strip across the top of the market. Pure CSS animation; pauses on hover and under reduced motion. */
export function TickerTape({ items }: { items: MarketProductWithSet[] }) {
  if (items.length === 0) return null;
  const doubled = [...items, ...items]; // seamless loop
  return (
    <div className="relative overflow-hidden rounded-xl border border-border bg-bg/70" aria-label="Market ticker">
      <div className="ticker-track flex w-max gap-8 whitespace-nowrap px-4 py-2 font-mono text-xs">
        {doubled.map((p, i) => {
          const pct = p.change30d.percent;
          const tone = pct === null || pct === 0 ? "text-muted" : pct > 0 ? "text-success" : "text-danger";
          return (
            <Link key={`${p.id}-${i}`} href={`/market/${p.set.slug}#${p.ticker}`} className="flex items-center gap-2 hover:text-text" aria-hidden={i >= items.length}>
              <span className="font-semibold text-text">{p.ticker}</span>
              <span>{formatCents(p.valueCents, { compact: true })}</span>
              <span className={tone}>{pct === null ? "NEW" : `${pct > 0 ? "▲" : pct < 0 ? "▼" : "■"} ${formatPercent(pct)}`}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
