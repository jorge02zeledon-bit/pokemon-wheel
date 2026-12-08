import { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { changeOverDays, changeSinceListing, sparkline, type PriceChange } from "@/lib/market";

/** Read models for imported cards and sealed listings. */
export interface CardQuote {
  id: string;
  name: string;
  number: string;
  rarity: string | null;
  kind: "CARD" | "SEALED";
  priceCents: number | null;
  priceVariant: string | null;
  pricedAt: Date | null;
  tcgplayerUrl: string | null;
  imageUrl: string | null;
  change7d: PriceChange;
  change30d: PriceChange;
  changeAll: PriceChange;
  spark: (number | null)[];
  symbol: string;
}

type Row = Awaited<ReturnType<typeof loadRows>>[number];
async function loadRows(setId: string) {
  return prisma.card.findMany({ where: { setId }, include: { history: { orderBy: { recordedAt: "asc" } }, set: { select: { code: true, slug: true, name: true } } } });
}

function toQuote(c: Row, now: Date): CardQuote {
  const history = c.history.map((h) => ({ priceCents: h.priceCents, at: h.recordedAt }));
  const cur = c.priceCents ?? 0;
  return {
    id: c.id, name: c.name, number: c.number, rarity: c.rarity, kind: c.kind, priceCents: c.priceCents, priceVariant: c.priceVariant, pricedAt: c.pricedAt, tcgplayerUrl: c.tcgplayerUrl, imageUrl: c.imageUrl,
    change7d: c.priceCents === null ? { deltaCents: null, percent: null, fromCents: null } : changeOverDays(history, cur, 7, now),
    change30d: c.priceCents === null ? { deltaCents: null, percent: null, fromCents: null } : changeOverDays(history, cur, 30, now),
    changeAll: c.priceCents === null ? { deltaCents: null, percent: null, fromCents: null } : changeSinceListing(history, cur),
    spark: sparkline(history, cur, 90, 30, now),
    symbol: c.kind === "CARD" ? `${c.set.code}-${c.number.split("/")[0]}` : `${c.set.code}·${c.name.slice(0, 18)}`,
  };
}

/** All cards and sealed listings of a set, each group sorted most to least expensive (unpriced last). */
export async function listSetCards(setId: string, now = new Date()) {
  const rows = await loadRows(setId);
  const quotes = rows.map((r) => toQuote(r, now)).sort((a, b) => (b.priceCents ?? -1) - (a.priceCents ?? -1));
  return { cards: quotes.filter((q) => q.kind === "CARD"), sealed: quotes.filter((q) => q.kind === "SEALED") };
}

/** Market-wide top cards by price, with their set. */
export async function topCards(limit = 10, now = new Date()) {
  const rows = await prisma.card.findMany({
    where: { kind: "CARD", priceCents: { not: null }, set: { isPublished: true } },
    orderBy: { priceCents: "desc" }, take: limit,
    include: { history: { orderBy: { recordedAt: "asc" } }, set: { select: { code: true, slug: true, name: true, accentColor: true } } },
  });
  return rows.map((r) => ({ ...toQuote(r, now), set: r.set }));
}

export async function cardCounts() {
  const [cards, sealed, sets] = await Promise.all([
    prisma.card.count({ where: { kind: "CARD" } }),
    prisma.card.count({ where: { kind: "SEALED" } }),
    prisma.cardSet.count({ where: { cardsSyncedAt: { not: null } } }),
  ]);
  return { cards, sealed, sets };
}

export async function getCard(id: string, now = new Date()) {
  const r = await prisma.card.findUnique({ where: { id }, include: { history: { orderBy: { recordedAt: "asc" } }, set: { select: { code: true, slug: true, name: true, accentColor: true, isPublished: true } } } });
  if (!r || !r.set.isPublished) return null;
  return { ...toQuote(r, now), prices: r.prices as { subTypeName: string; lowPrice?: number | null; midPrice?: number | null; highPrice?: number | null; marketPrice?: number | null }[] | null, set: r.set, supertype: r.supertype, subtypes: r.subtypes };
}

export interface SetTopCard { setId: string; id: string; name: string; number: string; rarity: string | null; priceCents: number; symbol: string; imageUrl: string | null }

/** The `n` most expensive cards of each given set, in one query. */
export async function topCardsPerSet(setIds: string[], n = 3): Promise<Map<string, SetTopCard[]>> {
  if (setIds.length === 0) return new Map();
  const rows = await prisma.$queryRaw<{ setId: string; id: string; name: string; number: string; rarity: string | null; priceCents: number; code: string; imageUrl: string | null }[]>`
    SELECT r."setId", r.id, r.name, r.number, r.rarity, r."priceCents", r.code, r."imageUrl" FROM (
      SELECT c."setId", c.id, c.name, c.number, c.rarity, c."priceCents", c."imageUrl", s.code,
             row_number() OVER (PARTITION BY c."setId" ORDER BY c."priceCents" DESC) AS rn
      FROM "Card" c JOIN "CardSet" s ON s.id = c."setId"
      WHERE c.kind = 'CARD' AND c."priceCents" IS NOT NULL AND c."setId" IN (${Prisma.join(setIds)})
    ) r WHERE r.rn <= ${n} ORDER BY r."setId", r.rn`;
  const out = new Map<string, SetTopCard[]>();
  for (const r of rows) {
    const list = out.get(r.setId) ?? [];
    list.push({ setId: r.setId, id: r.id, name: r.name, number: r.number, rarity: r.rarity, priceCents: r.priceCents, symbol: `${r.code}-${r.number.split("/")[0]}`, imageUrl: r.imageUrl });
    out.set(r.setId, list);
  }
  return out;
}

/** Card counts per set in one query. */
export async function cardCountsPerSet(setIds: string[]): Promise<Map<string, number>> {
  if (setIds.length === 0) return new Map();
  const rows = await prisma.card.groupBy({ by: ["setId"], where: { kind: "CARD", setId: { in: setIds } }, _count: { _all: true } });
  return new Map(rows.map((r) => [r.setId, r._count._all]));
}
