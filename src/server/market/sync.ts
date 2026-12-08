import { Prisma } from "@prisma/client";
import { createId as cuid } from "@paralleldrive/cuid2";
import { prisma } from "../db";
import { cardDisplayName, ext, headlinePriceCents, isCard, isExpansionGroup, parentGroup, type TcgGroup, type TcgPrice, type TcgProduct } from "@/lib/card-prices";

/**
 * Card, sealed-product and price importer backed by TCGCSV
 * (https://tcgcsv.com), which republishes TCGplayer's catalogue and market
 * prices once a day as JSON. Only text data is imported: names, numbers,
 * rarities and prices. Image URLs are deliberately ignored so no official
 * artwork is ever stored or displayed.
 *
 * Categories: 3 = Pokémon (English), 85 = Pokémon Japan.
 */
const BASE = "https://tcgcsv.com/tcgplayer";
export const CATEGORIES = { EN: 3, JA: 85 } as const;
/** Sword & Shield began in February 2020; older eras can be imported by group id from admin. */
export const DEFAULT_SINCE = new Date("2020-02-01T00:00:00Z");

/** TCGCSV's usage guidelines require a User-Agent that identifies the application. */
const USER_AGENT = `HonshuWheel/1.0 (+https://honshuwheel.com; market price importer)`;

async function getJson<T>(path: string, fetchImpl: typeof fetch): Promise<T> {
  const res = await fetchImpl(`${BASE}${path}`, { headers: { accept: "application/json", "user-agent": USER_AGENT }, signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`TCGCSV ${res.status} for ${path}`);
  return (await res.json()) as T;
}

export async function fetchGroups(categoryId: number, fetchImpl: typeof fetch = fetch): Promise<TcgGroup[]> {
  return (await getJson<{ results: TcgGroup[] }>(`/${categoryId}/groups`, fetchImpl)).results.map((g) => ({ ...g, categoryId }));
}

/** Parent groups worth importing by default, newest first. */
export function defaultImportable(groups: TcgGroup[], since = DEFAULT_SINCE, now = new Date()): TcgGroup[] {
  // Sub-groups (Trainer Gallery, Classic Collection…) are imported with their
  // parent, so only the parent has to pass the expansion filter.
  const parents = new Map<number, TcgGroup>();
  for (const g of groups) {
    const p = parentGroup(g, groups);
    if (!isExpansionGroup(p, since, now)) continue;
    parents.set(p.groupId, p);
  }
  return [...parents.values()].sort((a, b) => (b.publishedOn ?? "").localeCompare(a.publishedOn ?? ""));
}

function slugify(name: string): string {
  return name.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
/** "SV03: Obsidian Flames" -> "Obsidian Flames"; "SWSH: Crown Zenith" -> "Crown Zenith". */
export function cleanSetName(name: string): string {
  return name.replace(/^[A-Za-z0-9]{2,8}:\s*/, "").replace(/\s+Base Set$/, "").trim();
}

/** TCGplayer names that differ from the names used in our seeded reports. */
const NAME_ALIASES: Record<string, string> = { "Terastal Fest ex": "Terastal Festival ex", "High Class Pack: MEGA Dream ex": "MEGA Dream ex" };

/**
 * Find a set that was created before the importer existed (seeded reports,
 * admin-made sets) and has no TCGplayer link yet: same language and either
 * the same code as the group's abbreviation or the same (cleaned) name.
 */
async function findUnlinkedSet(g: TcgGroup, language: "EN" | "JA") {
  const name = cleanSetName(g.name);
  const names = [name, NAME_ALIASES[name] ?? name];
  const or: Prisma.CardSetWhereInput[] = names.map((n) => ({ name: { equals: n, mode: "insensitive" as const } }));
  if (g.abbreviation && /^[A-Za-z0-9]{2,6}$/.test(g.abbreviation)) or.push({ code: g.abbreviation.toUpperCase() });
  return prisma.cardSet.findFirst({ where: { tcgGroupId: null, language, OR: or }, orderBy: { sortOrder: "asc" } });
}

/** Create or update the CardSet row for a TCGplayer group, keeping admin-edited text. */
export async function upsertSetFromGroup(g: TcgGroup) {
  const language = g.categoryId === CATEGORIES.JA ? "JA" : "EN";
  const releaseDate = g.publishedOn ? new Date(`${g.publishedOn.slice(0, 10)}T00:00:00Z`) : null;
  const existing = (await prisma.cardSet.findFirst({ where: { tcgGroupId: g.groupId } })) ?? (await findUnlinkedSet(g, language));
  if (existing) {
    return prisma.cardSet.update({
      where: { id: existing.id },
      data: { tcgGroupId: g.groupId, ptcgoCode: g.abbreviation ?? existing.ptcgoCode, releaseDate: existing.releaseDate ?? releaseDate },
    });
  }

  const name = cleanSetName(g.name);
  let slug = slugify(name);
  if (await prisma.cardSet.findUnique({ where: { slug } })) slug = `${slug}-${language.toLowerCase()}-${g.groupId}`;
  let code = (g.abbreviation || name.replace(/[^A-Za-z0-9]/g, "").slice(0, 4)).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6) || `G${g.groupId}`;
  if (await prisma.cardSet.findUnique({ where: { code } })) code = `${code.slice(0, 4)}${String(g.groupId).slice(-2)}`;
  const series = language === "JA" ? "Japan" : /^SWSH/.test(g.name) ? "Sword & Shield" : /^SV/.test(g.name) ? "Scarlet & Violet" : /^ME/.test(g.name) ? "Mega Evolution" : releaseDate && releaseDate < new Date("2023-03-01") ? "Sword & Shield" : "Scarlet & Violet";
  return prisma.cardSet.create({
    data: {
      slug, code, name, series, language, releaseDate, tcgGroupId: g.groupId, ptcgoCode: g.abbreviation ?? null,
      summary: `${name} (${series}). Cards and sealed products priced from TCGplayer market data.`, accentColor: language === "JA" ? "#f87171" : "#22d3ee", isPublished: true, sortOrder: 500,
    },
  });
}

export interface SyncResult { setId: string; setName: string; products: number; cards: number; sealed: number; priced: number; changed: number; created: number }

/**
 * Import or refresh every TCGplayer product of a set (parent group plus its
 * sub-groups). Records a price point whenever a product's headline price changes.
 */
export async function syncGroup(groupId: number, fetchImpl: typeof fetch = fetch, allGroups?: TcgGroup[]): Promise<SyncResult> {
  const set = await prisma.cardSet.findUnique({ where: { tcgGroupId: groupId } });
  if (!set) throw new Error(`No CardSet with tcgGroupId ${groupId}; run upsertSetFromGroup first`);
  const categoryId = set.language === "JA" ? CATEGORIES.JA : CATEGORIES.EN;
  const groups = allGroups ?? (await fetchGroups(categoryId, fetchImpl));
  const members = groups.filter((g) => g.groupId === groupId || parentGroup(g, groups).groupId === groupId);

  const products: TcgProduct[] = [];
  const prices = new Map<number, TcgPrice[]>();
  for (const g of members) {
    const [pr, pc] = await Promise.all([
      getJson<{ results: TcgProduct[] }>(`/${categoryId}/${g.groupId}/products`, fetchImpl),
      getJson<{ results: TcgPrice[] }>(`/${categoryId}/${g.groupId}/prices`, fetchImpl),
    ]);
    products.push(...pr.results);
    for (const p of pc.results) prices.set(p.productId, [...(prices.get(p.productId) ?? []), p]);
  }

  const existing = new Map((await prisma.card.findMany({ where: { setId: set.id }, select: { id: true, apiId: true, priceCents: true } })).map((c) => [c.apiId, c]));
  let cards = 0, sealed = 0, priced = 0, changed = 0, created = 0;

  // Build every row first, then write in bulk: one multi-row upsert per chunk
  // and one createMany for price points, instead of two round trips per card.
  const now = new Date();
  type RowT = { apiId: string; kind: "CARD" | "SEALED"; productId: number; name: string; number: string; rarity: string | null; supertype: string; subtypes: string[]; prices: object; priceCents: number | null; priceVariant: string | null; url: string | null; imageUrl: string | null };
  const rows: RowT[] = [];
  const pricePoints: { apiId: string; priceCents: number }[] = [];
  for (const p of products) {
    const card = isCard(p);
    if (card) cards++;
    else sealed++;
    const head = headlinePriceCents(prices.get(p.productId) ?? []);
    if (head) priced++;
    const apiId = `tcg-${p.productId}`;
    const prev = existing.get(apiId);
    if (!prev) created++;
    if (head && (!prev || prev.priceCents !== head.cents)) {
      changed++;
      pricePoints.push({ apiId, priceCents: head.cents });
    }
    rows.push({
      apiId, kind: card ? "CARD" : "SEALED", productId: p.productId, name: cardDisplayName(p), number: ext(p, "Number") ?? "", rarity: ext(p, "Rarity"),
      supertype: card ? (ext(p, "Card Type") ? "Pokémon" : "Trainer") : "Sealed", subtypes: [ext(p, "Card Type"), ext(p, "Stage")].filter((x): x is string => !!x),
      prices: prices.get(p.productId) ?? [], priceCents: head?.cents ?? null, priceVariant: head?.variant ?? null, url: p.url ?? null,
      imageUrl: p.imageUrl && /^https:\/\//.test(p.imageUrl) ? p.imageUrl : null,
    });
  }

  const CHUNK = 150;
  for (let i = 0; i < rows.length; i += CHUNK) {
    const chunk = rows.slice(i, i + CHUNK);
    const values = chunk.map(
      (r) => Prisma.sql`(${cuid()}, ${set.id}, ${r.apiId}, ${r.kind}::"CardKind", ${r.productId}, ${r.name}, ${r.number}, ${r.rarity}, ${r.supertype}, ${r.subtypes}::text[], ${JSON.stringify(r.prices)}::jsonb, ${r.priceCents}, ${r.priceVariant}, ${now}, ${r.url}, ${r.imageUrl}, ${now}, ${now})`,
    );
    await prisma.$executeRaw`
      INSERT INTO "Card" ("id", "setId", "apiId", "kind", "tcgplayerProductId", "name", "number", "rarity", "supertype", "subtypes", "prices", "priceCents", "priceVariant", "pricedAt", "tcgplayerUrl", "imageUrl", "createdAt", "updatedAt")
      VALUES ${Prisma.join(values)}
      ON CONFLICT ("apiId") DO UPDATE SET
        "setId" = EXCLUDED."setId", "kind" = EXCLUDED."kind", "tcgplayerProductId" = EXCLUDED."tcgplayerProductId", "name" = EXCLUDED."name", "number" = EXCLUDED."number",
        "rarity" = EXCLUDED."rarity", "supertype" = EXCLUDED."supertype", "subtypes" = EXCLUDED."subtypes", "prices" = EXCLUDED."prices", "priceCents" = EXCLUDED."priceCents",
        "priceVariant" = EXCLUDED."priceVariant", "pricedAt" = EXCLUDED."pricedAt", "tcgplayerUrl" = EXCLUDED."tcgplayerUrl", "imageUrl" = EXCLUDED."imageUrl", "updatedAt" = EXCLUDED."updatedAt"`;
  }

  if (pricePoints.length > 0) {
    const ids = new Map((await prisma.card.findMany({ where: { apiId: { in: pricePoints.map((p) => p.apiId) } }, select: { id: true, apiId: true } })).map((c) => [c.apiId, c.id]));
    await prisma.cardPriceRecord.createMany({ data: pricePoints.map((p) => ({ cardId: ids.get(p.apiId)!, priceCents: p.priceCents, recordedAt: now })) });
  }
  await prisma.cardSet.update({ where: { id: set.id }, data: { cardsSyncedAt: new Date(), cardCount: cards } });
  return { setId: set.id, setName: set.name, products: products.length, cards, sealed, priced, changed, created };
}

/**
 * Register every importable set (both languages) and sync the `limit` stalest
 * ones. Used by the daily job and the admin "sync all" loop.
 */
export async function syncStalestSets(limit: number, fetchImpl: typeof fetch = fetch): Promise<SyncResult[]> {
  const byCat = new Map<number, TcgGroup[]>();
  const importable: TcgGroup[] = [];
  for (const cat of [CATEGORIES.EN, CATEGORIES.JA]) {
    const groups = await fetchGroups(cat, fetchImpl);
    byCat.set(cat, groups);
    for (const g of defaultImportable(groups)) { importable.push(g); await upsertSetFromGroup(g); }
  }
  await splitLegacyUnovaSet();
  await pruneAutoRegisteredSets(importable);
  await tidyAutoRegisteredNames();
  const rows = await prisma.cardSet.findMany({
    where: { tcgGroupId: { not: null } },
    orderBy: [{ cardsSyncedAt: { sort: "asc", nulls: "first" } }, { releaseDate: "desc" }],
    take: limit,
  });
  const out: SyncResult[] = [];
  for (const r of rows) out.push(await syncGroup(r.tcgGroupId!, fetchImpl, byCat.get(r.language === "JA" ? CATEGORIES.JA : CATEGORIES.EN)));
  return out;
}

/**
 * Remove auto-registered sets that no longer qualify (filter tightened, or
 * the group turned out to hold no cards). Sets with an article or with
 * HonshuWheel products are never touched.
 */
export async function pruneAutoRegisteredSets(importable: TcgGroup[]): Promise<number> {
  const keep = new Set(importable.map((g) => g.groupId));
  const candidates = await prisma.cardSet.findMany({
    where: { tcgGroupId: { not: null }, article: null, products: { none: {} } },
    select: { id: true, tcgGroupId: true, cardsSyncedAt: true, releaseDate: true, _count: { select: { cards: { where: { kind: "CARD" } } } } },
  });
  let removed = 0;
  const monthAgo = new Date(Date.now() - 30 * 86_400_000);
  for (const c of candidates) {
    const stale = !keep.has(c.tcgGroupId!);
    // Upcoming sets legitimately have no cards yet; only prune empties that are well past release.
    const empty = c.cardsSyncedAt !== null && c._count.cards === 0 && !!c.releaseDate && c.releaseDate < monthAgo;
    if (stale || empty) { await prisma.cardSet.delete({ where: { id: c.id } }); removed++; }
  }
  return removed;
}

/**
 * One-off migration of data seeded before the Unova pair was split: move the
 * combined "Black Bolt & White Flare" set's products to the two real sets and
 * remove it. No-op once done.
 */
export async function splitLegacyUnovaSet(): Promise<void> {
  const legacy = await prisma.cardSet.findUnique({ where: { slug: "black-bolt-white-flare" } });
  if (!legacy) return;
  const [bolt, flare] = await Promise.all([
    prisma.cardSet.findFirst({ where: { name: { equals: "Black Bolt", mode: "insensitive" }, language: "EN", id: { not: legacy.id } } }),
    prisma.cardSet.findFirst({ where: { name: { equals: "White Flare", mode: "insensitive" }, language: "EN", id: { not: legacy.id } } }),
  ]);
  if (!bolt || !flare) return; // wait until both real sets exist
  await prisma.product.updateMany({ where: { setId: legacy.id, slug: { startsWith: "black-bolt" } }, data: { setId: bolt.id } });
  await prisma.product.updateMany({ where: { setId: legacy.id, slug: { startsWith: "white-flare" } }, data: { setId: flare.id } });
  await prisma.product.updateMany({ where: { setId: legacy.id }, data: { setId: null } });
  await prisma.cardSet.delete({ where: { id: legacy.id } });
}

/** Fix names of auto-registered sets that still carry a "CODE: " prefix. */
export async function tidyAutoRegisteredNames(): Promise<number> {
  const rows = await prisma.cardSet.findMany({ where: { tcgGroupId: { not: null }, article: null }, select: { id: true, name: true } });
  let fixed = 0;
  for (const r of rows) {
    const clean = cleanSetName(r.name);
    if (clean !== r.name) { await prisma.cardSet.update({ where: { id: r.id }, data: { name: clean } }); fixed++; }
  }
  return fixed;
}

/** How many registered sets still need a first sync, and when the oldest sync was. */
export async function syncStatus() {
  const [total, never, oldest] = await Promise.all([
    prisma.cardSet.count({ where: { tcgGroupId: { not: null } } }),
    prisma.cardSet.count({ where: { tcgGroupId: { not: null }, cardsSyncedAt: null } }),
    prisma.cardSet.findFirst({ where: { tcgGroupId: { not: null }, cardsSyncedAt: { not: null } }, orderBy: { cardsSyncedAt: "asc" }, select: { cardsSyncedAt: true, name: true } }),
  ]);
  return { total, never, oldest };
}
