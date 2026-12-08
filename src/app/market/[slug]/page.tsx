import Link from "next/link";
import { notFound } from "next/navigation";
import { getMarketSet, listMarketSets } from "@/server/market/queries";
import { listSetCards } from "@/server/market/cards";
import { CardBoard } from "@/components/market/CardBoard";
import { CardImage } from "@/components/market/CardImage";
import { getSettings } from "@/server/settings";
import { formatCents } from "@/lib/money";
import { ProductRow } from "@/components/market/ProductRow";
import { ChangeBadge } from "@/components/market/ChangeBadge";
import { Sparkline } from "@/components/market/Sparkline";

export async function generateMetadata({ params }: PageProps<"/market/[slug]">) {
  const { slug } = await params;
  const set = await getMarketSet(slug);
  return { title: set ? `${set.name} · Market` : "Market", description: set?.summary ?? undefined };
}

/** Set report: the article, the quote board for the set, and neighbours. */
export default async function MarketSetPage({ params }: PageProps<"/market/[slug]">) {
  const { slug } = await params;
  const set = await getMarketSet(slug);
  if (!set) notFound();
  const [all, { cards, sealed }, settings] = await Promise.all([listMarketSets(), listSetCards(set.id), getSettings()]);
  const showImages = settings.showCardImages;
  const chase = cards[0];
  const idx = all.findIndex((s) => s.slug === slug);
  const prev = all[idx + 1];
  const next = all[idx - 1];
  const hero = set.products[0];
  const paragraphs = (set.article ?? "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

  return (
    <article className="space-y-8">
      <nav className="text-xs text-muted" aria-label="Breadcrumb"><Link href="/market" className="hover:text-text">Market</Link> / {set.name}</nav>

      <header className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-3">
          <p className="font-mono text-xs text-muted">
            <span className="rounded px-1.5 py-0.5 font-bold text-bg" style={{ background: set.accentColor }}>{set.code}</span>
            {" "}· {set.language === "JA" ? "Japan" : "English"} · {set.series}{set.releaseDate && <> · released {set.releaseDate.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</>}
          </p>
          <h1 className="text-3xl font-black leading-tight sm:text-4xl">{set.articleTitle ?? set.name}</h1>
          {set.summary && <p className="text-lg text-muted">{set.summary}</p>}
          <p className="text-xs text-muted">By the HonshuWheel desk · set report</p>
        </div>
        {hero && (
          <aside className="card space-y-2 p-4" aria-label="Headline quote">
            <p className="text-[10px] uppercase tracking-wide text-muted">Headline product</p>
            <p className="font-mono text-xs font-bold text-accent">{hero.ticker}</p>
            <p className="font-medium">{hero.name}</p>
            <p className="font-mono text-3xl font-black">{formatCents(hero.valueCents, { compact: true })}</p>
            <div className="flex flex-wrap gap-2"><ChangeBadge change={hero.change7d} label="7d" /><ChangeBadge change={hero.change30d} label="30d" /><ChangeBadge change={hero.changeAll} label="all" /></div>
            <Sparkline points={hero.spark} up={hero.change30d.percent === null ? null : hero.change30d.percent >= 0} width={280} height={56} />
            <p className="font-mono text-[10px] text-muted">90d range {formatCents(hero.range90d.lowCents, { compact: true })} – {formatCents(hero.range90d.highCents, { compact: true })}</p>
          </aside>
        )}
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-4 text-[15px] leading-relaxed">
          {paragraphs.length === 0 && <p className="text-muted">No report written for this set yet.</p>}
          {paragraphs.map((p, i) => <p key={i} className={i === 0 ? "first-letter:float-left first-letter:mr-2 first-letter:text-5xl first-letter:font-black first-letter:leading-none" : ""} style={i === 0 ? { ["--tw-first-letter-color" as string]: set.accentColor } : undefined}>{p}</p>)}
          <p className="border-l-2 border-border pl-3 text-xs text-muted">Original commentary by HonshuWheel. Not investment advice. Card and product names are used only to identify merchandise; no official artwork is reproduced.</p>
        </div>
        <aside className="space-y-4">
          {chase && (
            <div className="card flex gap-3 p-4 text-sm" style={{ borderLeft: `3px solid ${set.accentColor}` }}>
              <CardImage src={chase.imageUrl} alt={`${chase.name} ${chase.number}`} size={72} enabled={showImages} />
              <div>
              <p className="text-[10px] uppercase tracking-wide text-muted">Chase card</p>
              <p className="font-mono text-xs font-bold text-accent">{chase.symbol}</p>
              <Link href={`/market/${set.slug}/cards/${chase.id}`} className="font-medium hover:text-accent">{chase.name}</Link>
              <p className="text-xs text-muted">{chase.number}{chase.rarity && ` · ${chase.rarity}`}</p>
              <p className="font-mono text-2xl font-black">{chase.priceCents !== null ? formatCents(chase.priceCents) : "—"}</p>
              <ChangeBadge change={chase.change30d} label="30d" />
              </div>
            </div>
          )}
          <div className="card p-4 text-sm">
            <h2 className="font-bold">Set at a glance</h2>
            <dl className="mt-2 space-y-1 font-mono text-xs">
              <div className="flex justify-between"><dt className="text-muted">Cards priced</dt><dd>{cards.filter((c) => c.priceCents !== null).length} / {cards.length}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Products listed</dt><dd>{set.products.length}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Top price</dt><dd>{formatCents(set.topCents, { compact: true })}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Floor price</dt><dd>{formatCents(set.floorCents, { compact: true })}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Set cap</dt><dd>{formatCents(set.capCents, { compact: true })}</dd></div>
            </dl>
          </div>
          {set.products.some((p) => p.wheels.length > 0) && (
            <div className="card p-4 text-sm">
              <h2 className="font-bold">Win it on a wheel</h2>
              <ul className="mt-2 space-y-1 text-xs">
                {[...new Map(set.products.flatMap((p) => p.wheels).map((w) => [w.slug, w])).values()].map((w) => <li key={w.slug}><Link href={`/wheels/${w.slug}`} className="text-accent hover:underline">{w.name} →</Link></li>)}
              </ul>
            </div>
          )}
        </aside>
      </div>

      <CardBoard setSlug={set.slug} items={cards} title={`${set.name} chase board`} kind="CARD" showImages={showImages} />
      <CardBoard setSlug={set.slug} items={sealed} title={`${set.name} sealed on TCGplayer`} kind="SEALED" initial={10} showImages={showImages} />

      {set.products.length > 0 && (
      <section className="card p-5" aria-labelledby="quotes">
        <h2 id="quotes" className="text-lg font-bold">{set.name} HonshuWheel listings</h2>
        <p className="text-xs text-muted">Products we list and award on the wheels, most to least expensive, at our listed values.</p>
        <ol className="mt-2 divide-y divide-border">{set.products.map((p, i) => <ProductRow key={p.id} p={p} rank={i + 1} />)}</ol>
      </section>
      )}

      <nav className="flex justify-between text-sm" aria-label="Other sets">
        <span>{prev && <Link href={`/market/${prev.slug}`} className="text-accent hover:underline">← {prev.name}</Link>}</span>
        <span>{next && <Link href={`/market/${next.slug}`} className="text-accent hover:underline">{next.name} →</Link>}</span>
      </nav>
    </article>
  );
}
