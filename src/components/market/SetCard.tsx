import Link from "next/link";
import { formatCents } from "@/lib/money";
import type { MarketSet } from "@/server/market/queries";
import { ProductRow } from "./ProductRow";

export function SetCard({ set, limit }: { set: MarketSet; limit?: number }) {
  const shown = limit ? set.products.slice(0, limit) : set.products;
  return (
    <section className="card overflow-hidden" style={{ borderTop: `3px solid ${set.accentColor}` }} aria-labelledby={`set-${set.slug}`}>
      <header className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
        <div className="min-w-0">
          <p className="font-mono text-xs text-muted">
            <span className="font-bold" style={{ color: set.accentColor }}>{set.code}</span> · {set.language === "JA" ? "Japan" : "English"} · {set.series}
            {set.releaseDate && <> · released {set.releaseDate.toLocaleDateString("en-US", { month: "short", year: "numeric" })}</>}
          </p>
          <h2 id={`set-${set.slug}`} className="text-xl font-bold">
            <Link href={`/market/${set.slug}`} className="hover:text-accent">{set.name}</Link>
          </h2>
          {set.summary && <p className="mt-1 max-w-2xl text-sm text-muted">{set.summary}</p>}
        </div>
        <dl className="grid grid-cols-3 gap-4 text-right font-mono text-sm">
          <div><dt className="text-[10px] uppercase tracking-wide text-muted">Top</dt><dd>{formatCents(set.topCents, { compact: true })}</dd></div>
          <div><dt className="text-[10px] uppercase tracking-wide text-muted">Floor</dt><dd>{formatCents(set.floorCents, { compact: true })}</dd></div>
          <div><dt className="text-[10px] uppercase tracking-wide text-muted">Set cap</dt><dd>{formatCents(set.capCents, { compact: true })}</dd></div>
        </dl>
      </header>
      <ol className="mt-3 divide-y divide-border px-5 pb-4">
        {shown.map((p, i) => <ProductRow key={p.id} p={p} rank={i + 1} />)}
      </ol>
      <footer className="flex items-center justify-between border-t border-border bg-bg/40 px-5 py-3 text-sm">
        <span className="text-muted">{set.products.length} product{set.products.length === 1 ? "" : "s"}, most to least expensive</span>
        <Link href={`/market/${set.slug}`} className="font-semibold text-accent hover:underline">Read the set report →</Link>
      </footer>
    </section>
  );
}
