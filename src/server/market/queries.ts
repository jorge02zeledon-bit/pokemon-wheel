import { prisma } from "../db";
import { changeOverDays, changeSinceListing, equalWeightIndex, rangeOverDays, sparkline, type PriceChange } from "@/lib/market";

/**
 * Read models for the Market section. Values are the admin-managed listed
 * values; movement comes from the PriceRecord history.
 */
export interface MarketProduct {
  id: string;
  slug: string;
  name: string;
  ticker: string;
  category: string;
  valueCents: number;
  stock: number;
  isActive: boolean;
  imageUrl: string | null;
  change7d: PriceChange;
  change30d: PriceChange;
  changeAll: PriceChange;
  range90d: { highCents: number; lowCents: number };
  spark: (number | null)[];
  listedAt: Date | null;
  lastUpdatedAt: Date | null;
  /** Wheels that can award this product (slug + name). */
  wheels: { slug: string; name: string }[];
}

export interface MarketSet {
  id: string;
  slug: string;
  code: string;
  name: string;
  series: string | null;
  language: "EN" | "JA";
  releaseDate: Date | null;
  summary: string | null;
  articleTitle: string | null;
  article: string | null;
  accentColor: string;
  products: MarketProduct[];
  /** Sum of listed values of all products in the set ("set cap"). */
  capCents: number;
  topCents: number;
  floorCents: number;
}

const INCLUDE = {
  products: {
    where: { ticker: { not: null } },
    include: { priceHistory: { orderBy: { recordedAt: "asc" as const } }, tiers: { include: { tier: { include: { wheel: { select: { slug: true, name: true, isActive: true } } } } } } },
  },
};

type Row = NonNullable<Awaited<ReturnType<typeof loadSetRow>>>;
async function loadSetRow(slug: string) {
  return prisma.cardSet.findUnique({ where: { slug }, include: INCLUDE });
}

function toMarketProduct(p: Row["products"][number], now: Date): MarketProduct {
  const history = p.priceHistory.map((h) => ({ priceCents: h.priceCents, at: h.recordedAt }));
  const wheels = new Map<string, { slug: string; name: string }>();
  for (const tp of p.tiers) if (tp.tier.wheel.isActive && tp.tier.oddsBps > 0) wheels.set(tp.tier.wheel.slug, { slug: tp.tier.wheel.slug, name: tp.tier.wheel.name });
  return {
    id: p.id, slug: p.slug, name: p.name, ticker: p.ticker!, category: p.category, valueCents: p.valueCents, stock: p.stock, isActive: p.isActive, imageUrl: p.imageUrl,
    change7d: changeOverDays(history, p.valueCents, 7, now),
    change30d: changeOverDays(history, p.valueCents, 30, now),
    changeAll: changeSinceListing(history, p.valueCents),
    range90d: rangeOverDays(history, p.valueCents, 90, now),
    spark: sparkline(history, p.valueCents, 90, 30, now),
    listedAt: history[0]?.at ?? null,
    lastUpdatedAt: history.length ? history[history.length - 1].at : null,
    wheels: [...wheels.values()],
  };
}

function toMarketSet(s: Row, now: Date): MarketSet {
  const products = s.products.map((p) => toMarketProduct(p, now)).sort((a, b) => b.valueCents - a.valueCents);
  return {
    id: s.id, slug: s.slug, code: s.code, name: s.name, series: s.series, language: s.language, releaseDate: s.releaseDate, summary: s.summary,
    articleTitle: s.articleTitle, article: s.article, accentColor: s.accentColor, products,
    capCents: products.reduce((a, p) => a + p.valueCents, 0),
    topCents: products[0]?.valueCents ?? 0,
    floorCents: products.length ? products[products.length - 1].valueCents : 0,
  };
}

/** All published sets, newest release first, each with products most-to-least expensive. */
export async function listMarketSets(now = new Date()): Promise<MarketSet[]> {
  const rows = await prisma.cardSet.findMany({ where: { isPublished: true }, orderBy: [{ releaseDate: "desc" }, { sortOrder: "asc" }], include: INCLUDE });
  return rows.map((r) => toMarketSet(r, now));
}

export async function getMarketSet(slug: string, now = new Date()): Promise<MarketSet | null> {
  const row = await loadSetRow(slug);
  return row && row.isPublished ? toMarketSet(row, now) : null;
}

/** Market-wide summary: index, movers, most expensive products. */
export function summarize(sets: MarketSet[]) {
  const all = sets.flatMap((s) => s.products.map((p) => ({ ...p, set: { slug: s.slug, name: s.name, code: s.code, accentColor: s.accentColor } })));
  const boxes = all.filter((p) => p.category === "BOOSTER_BOX" || p.category === "JAPANESE_BOX");
  const index30 = equalWeightIndex(boxes.map((p) => p.change30d));
  const index7 = equalWeightIndex(boxes.map((p) => p.change7d));
  const withMove = all.filter((p) => p.change30d.percent !== null && p.change30d.percent !== 0);
  const gainers = [...withMove].sort((a, b) => (b.change30d.percent ?? 0) - (a.change30d.percent ?? 0)).slice(0, 5);
  const losers = [...withMove].sort((a, b) => (a.change30d.percent ?? 0) - (b.change30d.percent ?? 0)).slice(0, 5);
  const mostExpensive = [...all].sort((a, b) => b.valueCents - a.valueCents).slice(0, 5);
  const totalCap = all.reduce((a, p) => a + p.valueCents, 0);
  return { all, boxes, index30, index7, gainers, losers, mostExpensive, totalCap, lastUpdated: all.reduce<Date | null>((m, p) => (p.lastUpdatedAt && (!m || p.lastUpdatedAt > m) ? p.lastUpdatedAt : m), null) };
}

export type MarketSummary = ReturnType<typeof summarize>;
export type MarketProductWithSet = MarketSummary["all"][number];
