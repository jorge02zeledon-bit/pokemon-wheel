import Link from "next/link";
import { notFound } from "next/navigation";
import { getCard } from "@/server/market/cards";
import { formatCents } from "@/lib/money";
import { variantLabel } from "@/lib/card-prices";
import { ChangeBadge } from "@/components/market/ChangeBadge";
import { Sparkline } from "@/components/market/Sparkline";
import { CardImage, CardImageCredit } from "@/components/market/CardImage";
import { getSettings } from "@/server/settings";

export async function generateMetadata({ params }: PageProps<"/market/[slug]/cards/[cardId]">) {
  const { cardId } = await params;
  const c = await getCard(cardId);
  return { title: c ? `${c.name} ${c.number} · ${c.set.name}` : "Card" };
}

/** Single card quote page: price by printing, history sparkline, external listing link. No card image by design. */
export default async function CardPage({ params }: PageProps<"/market/[slug]/cards/[cardId]">) {
  const { slug, cardId } = await params;
  const [c, settings] = await Promise.all([getCard(cardId), getSettings()]);
  if (!c || c.set.slug !== slug) notFound();
  const showImages = settings.showCardImages;
  const up = c.change30d.percent === null ? null : c.change30d.percent >= 0;
  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <nav className="text-xs text-muted" aria-label="Breadcrumb"><Link href="/market" className="hover:text-text">Market</Link> / <Link href={`/market/${c.set.slug}`} className="hover:text-text">{c.set.name}</Link> / {c.name}</nav>
      <header className="card flex flex-wrap gap-6 p-6" style={{ borderTop: `3px solid ${c.set.accentColor}` }}>
        <CardImage src={c.imageUrl} alt={`${c.name} ${c.number}`} size={200} enabled={showImages} />
        <div className="min-w-0 flex-1 space-y-3">
        <p className="font-mono text-xs"><span className="font-bold" style={{ color: c.set.accentColor }}>{c.symbol}</span> <span className="text-muted">· {c.set.name}{c.number && ` · ${c.number}`}{c.rarity && ` · ${c.rarity}`}</span></p>
        <h1 className="text-3xl font-black">{c.name}</h1>
        <div className="flex flex-wrap items-end gap-4">
          <p className="font-mono text-4xl font-black">{c.priceCents === null ? "—" : formatCents(c.priceCents)}</p>
          {c.priceVariant && <span className="badge border border-border">{variantLabel(c.priceVariant)}</span>}
          <ChangeBadge change={c.change7d} label="7d" /><ChangeBadge change={c.change30d} label="30d" /><ChangeBadge change={c.changeAll} label="since tracked" />
        </div>
        <Sparkline points={c.spark} up={up} width={520} height={72} />
        <p className="text-xs text-muted">TCGplayer market price{c.pricedAt && `, updated ${c.pricedAt.toLocaleDateString("en-US")}`}. {c.tcgplayerUrl && <a href={c.tcgplayerUrl} target="_blank" rel="noopener noreferrer" className="text-accent underline">View listing on TCGplayer ↗</a>}</p>
        <CardImageCredit enabled={showImages} />
        </div>
      </header>
      {c.prices && c.prices.length > 0 && (
        <section className="card p-5">
          <h2 className="font-bold">Price by printing</h2>
          <table className="mt-2 w-full font-mono text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-muted"><tr><th className="py-1">Printing</th><th className="py-1 text-right">Low</th><th className="py-1 text-right">Mid</th><th className="py-1 text-right">Market</th><th className="py-1 text-right">High</th></tr></thead>
            <tbody className="divide-y divide-border">
              {c.prices.map((p) => (
                <tr key={p.subTypeName}><td className="py-1 font-sans">{variantLabel(p.subTypeName)}</td>{[p.lowPrice, p.midPrice, p.marketPrice, p.highPrice].map((v, i) => <td key={i} className="py-1 text-right">{v ? formatCents(Math.round(v * 100)) : "—"}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      <p className="text-xs text-muted">Prices via TCGplayer market data published by TCGCSV. Card names and numbers are used only to identify merchandise{showImages ? "" : "; no card images are reproduced"}. Not investment advice.</p>
    </article>
  );
}
