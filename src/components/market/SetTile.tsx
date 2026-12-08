import Link from "next/link";
import { formatCents } from "@/lib/money";
import type { MarketSet } from "@/server/market/queries";
import type { SetTopCard } from "@/server/market/cards";
import { CardImage } from "./CardImage";

/** Compact index tile for a set: chase cards, top sealed listing, counts. */
export function SetTile({ set, topCards, cardCount, showImages = false }: { set: MarketSet; topCards: SetTopCard[]; cardCount: number; showImages?: boolean }) {
  const topProduct = set.products[0];
  return (
    <article className="card flex flex-col gap-3 p-4" style={{ borderTop: `3px solid ${set.accentColor}` }}>
      <header>
        <p className="font-mono text-[11px] text-muted">
          <span className="font-bold" style={{ color: set.accentColor }}>{set.code}</span> · {set.language === "JA" ? "JP" : "EN"}
          {set.releaseDate && <> · {set.releaseDate.toLocaleDateString("en-US", { month: "short", year: "numeric" })}</>}
        </p>
        <h2 className="text-base font-bold leading-tight"><Link href={`/market/${set.slug}`} className="hover:text-accent">{set.name}</Link></h2>
      </header>
      {topCards.length > 0 ? (
        <ol className="space-y-1 text-sm">
          {topCards.map((c, i) => (
            <li key={c.id} className="flex items-center justify-between gap-2">
              <CardImage src={c.imageUrl} alt="" size={28} enabled={showImages} />
              <span className="min-w-0 flex-1 truncate"><span className="font-mono text-[11px] text-muted">#{i + 1} </span><Link href={`/market/${set.slug}/cards/${c.id}`} className="hover:text-accent">{c.name}</Link> <span className="text-[11px] text-muted">{c.number}</span></span>
              <span className="shrink-0 font-mono font-semibold">{formatCents(c.priceCents, { compact: c.priceCents >= 10000 })}</span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-xs text-muted">{cardCount === 0 && set.products.length > 0 ? "Sealed listings only." : "Cards not imported yet."}</p>
      )}
      <footer className="mt-auto flex items-center justify-between border-t border-border pt-2 text-[11px] text-muted">
        <span>{cardCount > 0 ? `${cardCount} cards` : "—"}{topProduct && <> · top sealed {formatCents(topProduct.valueCents, { compact: true })}</>}</span>
        <Link href={`/market/${set.slug}`} className="font-semibold text-accent hover:underline">Open →</Link>
      </footer>
    </article>
  );
}
