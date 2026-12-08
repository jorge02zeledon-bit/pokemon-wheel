import Link from "next/link";
import { Suspense } from "react";
import { listMarketSets, summarize } from "@/server/market/queries";
import { cardCounts, cardCountsPerSet, topCards, topCardsPerSet } from "@/server/market/cards";
import { SetTile } from "@/components/market/SetTile";
import { CardImage, CardImageCredit } from "@/components/market/CardImage";
import { getSettings } from "@/server/settings";
import { formatCents } from "@/lib/money";
import { formatPercent } from "@/lib/market";
import { TickerTape } from "@/components/market/TickerTape";
import { MarketFilters } from "@/components/market/MarketFilters";
import { ChangeBadge } from "@/components/market/ChangeBadge";

export const metadata = { title: "Market", description: "Sealed product prices by set, most to least expensive, with set reports." };

export default async function MarketPage({ searchParams }: PageProps<"/market">) {
  const sp = await searchParams;
  const lang = sp.lang === "EN" || sp.lang === "JA" ? sp.lang : null;
  const q = typeof sp.q === "string" ? sp.q.toLowerCase() : "";
  const [all, chase, counts, settings] = await Promise.all([listMarketSets(), topCards(10), cardCounts(), getSettings()]);
  const showImages = settings.showCardImages;
  const m = summarize(all);
  const sets = all.filter((s) => (!lang || s.language === lang) && (!q || s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q) || s.products.some((p) => p.ticker.toLowerCase().includes(q) || p.name.toLowerCase().includes(q))));
  const [perSet, perSetCounts] = await Promise.all([topCardsPerSet(sets.map((s) => s.id), 3), cardCountsPerSet(sets.map((s) => s.id))]);
  const idxTone = m.index30.percent === null ? "text-muted" : m.index30.percent >= 0 ? "text-success" : "text-danger";

  return (
    <div className="space-y-8">
      <header className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-accent">HonshuWheel Market</p>
            <h1 className="text-3xl font-black">Every set, every card, every sealed product</h1>
            <p className="mt-1 max-w-2xl text-muted">Each expansion since 2020, English and Japanese, with its cards and sealed listings ranked from most to least expensive at TCGplayer market prices, plus a report on each set and the HonshuWheel listed values you can win on the wheels.</p>
          </div>
          <p className="font-mono text-xs text-muted">
            Market open 24/7 · {counts.cards.toLocaleString()} cards · {counts.sealed.toLocaleString()} sealed listings · {all.length} sets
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

      {chase.length > 0 && (
        <section className="card p-5" aria-label="Top chase cards">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-bold">Top chase cards across all sets</h2>
            <p className="text-xs text-muted">TCGplayer market price, highest printing</p>
          </div>
          <ol className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {chase.map((c, i) => (
              <li key={c.id} className="rounded-xl border border-border bg-bg/40 p-3">
                <CardImage src={c.imageUrl} alt="" size={56} enabled={showImages} />
                <p className="font-mono text-xs text-muted">#{i + 1} · <span className="font-bold" style={{ color: c.set.accentColor }}>{c.symbol}</span></p>
                <Link href={`/market/${c.set.slug}/cards/${c.id}`} className="block truncate text-sm font-medium hover:text-accent" title={c.name}>{c.name}</Link>
                <p className="truncate text-[11px] text-muted">{c.set.name} · {c.number}{c.rarity && ` · ${c.rarity}`}</p>
                <p className="font-mono text-lg font-bold">{formatCents(c.priceCents ?? 0)}</p>
                <ChangeBadge change={c.change30d} label="30d" />
              </li>
            ))}
          </ol>
          <div className="mt-2"><CardImageCredit enabled={showImages} /></div>
        </section>
      )}

      <Suspense fallback={null}><MarketFilters total={sets.length} /></Suspense>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sets.length === 0 && <p className="card p-6 text-center text-muted sm:col-span-full">No sets match.</p>}
        {sets.map((s) => <SetTile key={s.id} set={s} topCards={perSet.get(s.id) ?? []} cardCount={perSetCounts.get(s.id) ?? 0} showImages={showImages} />)}
      </div>

      <p className="text-xs text-muted">
        Card and sealed-listing prices are TCGplayer market prices published daily by TCGCSV; HonshuWheel listed values (used for prizes and buyback) are set by staff. Neither is a live exchange feed.
        HonshuWheel is not affiliated with, endorsed by, or sponsored by The Pokémon Company, Nintendo, Creatures, or Game Freak.
      </p>
    </div>
  );
}
