"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { CardQuote } from "@/server/market/cards";
import { formatCents } from "@/lib/money";
import { variantLabel } from "@/lib/card-prices";
import { ChangeBadge } from "./ChangeBadge";
import { Sparkline } from "./Sparkline";
import { CardImage, CardImageCredit } from "./CardImage";

/**
 * Ranked card list for a set with search and "show more". Rendered client-side
 * so a 250-card set stays snappy; no card images, text only.
 */
export function CardBoard({ setSlug, items, title, initial = 25, kind, showImages = false }: { setSlug: string; items: CardQuote[]; title: string; initial?: number; kind: "CARD" | "SEALED"; showImages?: boolean }) {
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(initial);
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? items.filter((c) => c.name.toLowerCase().includes(s) || c.number.toLowerCase().includes(s) || (c.rarity ?? "").toLowerCase().includes(s)) : items;
  }, [items, q]);
  const shown = filtered.slice(0, limit);
  if (items.length === 0) return null;
  return (
    <section className="card p-5" aria-label={title}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">{title}</h2>
          <p className="text-xs text-muted">{items.length} listings, most to least expensive · TCGplayer market price{items[0]?.pricedAt ? ` · prices as of ${new Date(items[0].pricedAt).toLocaleDateString("en-US")}` : ""}</p>
        </div>
        <input type="search" className="input max-w-xs" placeholder={kind === "CARD" ? "Search name, number or rarity…" : "Search…"} value={q} onChange={(e) => { setQ(e.target.value); setLimit(initial); }} aria-label={`Search ${title}`} />
      </div>
      <ol className="mt-3 divide-y divide-border">
        {shown.map((c, i) => {
          const up = c.change30d.percent === null ? null : c.change30d.percent >= 0;
          return (
            <li key={c.id} className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-3 py-2 sm:grid-cols-[2.5rem_minmax(0,1fr)_7rem_6rem_6rem_6rem]">
              <span className="font-mono text-xs text-muted">#{i + 1}</span>
              <div className="flex min-w-0 items-center gap-3">
              <CardImage src={c.imageUrl} alt="" size={40} enabled={showImages} />
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-x-2">
                  <span className="font-mono text-xs font-bold text-accent">{c.symbol}</span>
                  <Link href={`/market/${setSlug}/cards/${c.id}`} className="truncate font-medium hover:text-accent">{c.name}</Link>
                </p>
                <p className="text-xs text-muted">{kind === "CARD" ? <>{c.number}{c.rarity && ` · ${c.rarity}`}</> : "Sealed"}{c.priceVariant && c.priceVariant !== "Normal" && ` · ${variantLabel(c.priceVariant)}`}</p>
              </div>
              </div>
              <div className="hidden sm:block"><Sparkline points={c.spark} up={up} width={96} height={28} /></div>
              <div className="text-right font-mono font-semibold">{c.priceCents === null ? <span className="text-muted">—</span> : formatCents(c.priceCents)}</div>
              <div className="hidden text-right sm:block"><ChangeBadge change={c.change7d} label="7d" /></div>
              <div className="hidden text-right sm:block"><ChangeBadge change={c.change30d} label="30d" /></div>
            </li>
          );
        })}
      </ol>
      {filtered.length > shown.length && (
        <button type="button" className="btn-secondary mt-3 w-full" onClick={() => setLimit((l) => l + 50)}>Show more ({filtered.length - shown.length} remaining)</button>
      )}
      {filtered.length === 0 && <p className="py-4 text-center text-sm text-muted">No matches.</p>}
      <div className="mt-3"><CardImageCredit enabled={showImages} /></div>
    </section>
  );
}
