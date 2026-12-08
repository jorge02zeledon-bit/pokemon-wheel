import Link from "next/link";
import { Suspense } from "react";
import { listMarketSets, summarize } from "@/server/market/queries";
import { formatCents } from "@/lib/money";
import { formatPercent } from "@/lib/market";
import { TickerTape } from "@/components/market/TickerTape";
import { SetCard } from "@/components/market/SetCard";
import { MarketFilters } from "@/components/market/MarketFilters";
import { ChangeBadge } from "@/components/market/ChangeBadge";

export const metadata = { title: "Market", description: "Sealed product prices by set, most to least expensive, with set reports." };

export default async function MarketPage({ searchParams }: PageProps<"/market">) {
  const sp = await searchParams;
  const lang = sp.lang === "EN" || sp.lang === "JA" ? sp.lang : null;
  const q = typeof sp.q === "string" ? sp.q.toLowerCase() : "";
  const all = await listMarketSets();
  const m = summarize(all);
  const sets = all.filter((s) => (!lang || s.language === lang) && (!q || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q) || s.products.some((p) => p.ticker.toLowerCase().includes(q) || p.name.toLowerCase().includes(q))));
  const idxTone = m.index30.percent === null ? "text-muted" : m.index30.percent >= 0 ? "text-success" : "text-danger";

  return (
    <div className="space-y-8">
      <header className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-accent">HonshuWheel Market</p>
            <h1 className="text-3xl font-black">Sealed product prices, set by set</h1>
            <p className="mt-1 max-w-2xl text-muted">Every expansion, every sealed product, ranked from most to least expensive, with a report on each set. Prices are our listed values, updated by staff; changes show how they have moved.</p>
          </div>
          <p className="font-mono text-xs text-muted">
            Market open 24/7 · {m.all.length} listings · last update {m.lastUpdated ? m.lastUpdated.toLocaleDateString("en-US") : "—"}
          </p>
        </div>
        <TickerTape items={m.all} />
      </header>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Market summary">
        <div className="card p-4">
          <p className="text-[10px] uppercase tracking-wide text-muted">Sealed Box Index (30d)</p>
          <p className={`font-mono text-2xl font-black ${idxTone}`}>{m.index30.value.toFixed(1)}</p>
          <p className="text-xs text-muted">{m.index30.percent === null ? "Equal-weighted booster boxes · needs 30 days of history" : `${formatPercent(m.index30.percent)} · ${m.index30.members} boxes, equal-weighted`}</p>
        </div>
        <div className="card p-4">
          <p className="text-[10px] uppercase tracking-wide text-muted">Total listed value</p>
          <p className="font-mono text-2xl font-black">{formatCents(m.totalCap, { compact: true })}</p>
          <p className="text-xs text-muted">One of each listed product</p>
        </div>
        <div className="card p-4">
          <p className="text-[10px] uppercase tracking-wide text-muted">Top gainers (30d)</p>
          {m.gainers.length === 0 ? <p className="text-xs text-muted">No movement recorded yet</p> : (
            <ul className="space-y-1 text-xs">{m.gainers.slice(0, 3).map((p) => <li key={p.id} className="flex justify-between gap-2"><Link href={`/market/${p.set.slug}#${p.ticker}`} className="font-mono text-text hover:text-accent">{p.ticker}</Link><ChangeBadge change={p.change30d} /></li>)}</ul>
          )}
        </div>
        <div className="card p-4">
          <p className="text-[10px] uppercase tracking-wide text-muted">Top losers (30d)</p>
          {m.losers.length === 0 ? <p className="text-xs text-muted">No movement recorded yet</p> : (
            <ul className="space-y-1 text-xs">{m.losers.slice(0, 3).map((p) => <li key={p.id} className="flex justify-between gap-2"><Link href={`/market/${p.set.slug}#${p.ticker}`} className="font-mono text-text hover:text-accent">{p.ticker}</Link><ChangeBadge change={p.change30d} /></li>)}</ul>
          )}
        </div>
      </section>

      <section className="card p-5" aria-label="Most expensive listings">
        <h2 className="text-lg font-bold">Most expensive sealed products</h2>
        <ol className="mt-3 grid gap-2 sm:grid-cols-5">
          {m.mostExpensive.map((p, i) => (
            <li key={p.id} className="rounded-xl border border-border bg-bg/40 p-3">
              <p className="font-mono text-xs text-muted">#{i + 1} · <span className="font-bold" style={{ color: p.set.accentColor }}>{p.ticker}</span></p>
              <p className="truncate text-sm font-medium" title={p.name}>{p.name}</p>
              <p className="font-mono text-lg font-bold">{formatCents(p.valueCents, { compact: true })}</p>
              <ChangeBadge change={p.change30d} label="30d" />
            </li>
          ))}
        </ol>
      </section>

      <Suspense fallback={null}><MarketFilters total={sets.length} /></Suspense>

      <div className="space-y-6">
        {sets.length === 0 && <p className="card p-6 text-center text-muted">No sets match.</p>}
        {sets.map((s) => <SetCard key={s.id} set={s} limit={5} />)}
      </div>

      <p className="text-xs text-muted">
        Listed values are HonshuWheel staff estimates of typical US sealed prices and are used for buyback and prize values across the site. They are not a live exchange feed.
        HonshuWheel is not affiliated with, endorsed by, or sponsored by The Pokémon Company, Nintendo, Creatures, or Game Freak.
      </p>
    </div>
  );
}
