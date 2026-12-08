/**
 * Pure helpers for TCGplayer catalogue and price data as published by TCGCSV
 * (https://tcgcsv.com): daily JSON dumps of groups (sets), products (cards and
 * sealed items) and prices per printing ("subTypeName").
 */
export interface TcgPrice {
  productId: number;
  lowPrice?: number | null;
  midPrice?: number | null;
  highPrice?: number | null;
  marketPrice?: number | null;
  directLowPrice?: number | null;
  subTypeName: string;
}
export interface TcgProduct {
  productId: number;
  name: string;
  cleanName?: string;
  groupId: number;
  url?: string;
  imageUrl?: string;
  extendedData?: { name: string; displayName?: string; value: string }[];
}
export interface TcgGroup {
  groupId: number;
  name: string;
  abbreviation?: string | null;
  isSupplemental?: boolean;
  publishedOn?: string;
  categoryId: number;
}

/** Printings in order of preference when several share the same market price. */
export const VARIANT_PREFERENCE = ["Holofoil", "Normal", "Reverse Holofoil", "1st Edition Holofoil", "1st Edition", "Unlimited Holofoil", "Unlimited"];

/**
 * Headline price for a product: the highest market price across its
 * printings (so a chase holo is never hidden behind a cheap non-holo copy),
 * falling back to mid price when no market price exists.
 */
export function headlinePriceCents(prices: readonly TcgPrice[]): { cents: number; variant: string } | null {
  let best: { cents: number; variant: string } | null = null;
  const sorted = [...prices].sort((a, b) => rank(a.subTypeName) - rank(b.subTypeName));
  for (const p of sorted) {
    const usd = p.marketPrice ?? p.midPrice ?? null;
    if (usd === null || usd === undefined || !(usd > 0)) continue;
    const cents = Math.round(usd * 100);
    if (!best || cents > best.cents) best = { cents, variant: p.subTypeName };
  }
  return best;
}
function rank(v: string): number {
  const i = VARIANT_PREFERENCE.indexOf(v);
  return i === -1 ? VARIANT_PREFERENCE.length : i;
}

/** Extended-data lookup, e.g. ext(product, "Number") -> "199/165". */
export function ext(p: TcgProduct, name: string): string | null {
  return p.extendedData?.find((e) => e.name === name)?.value ?? null;
}

/** A product is a card when it carries a collector number; everything else is sealed. */
export function isCard(p: TcgProduct): boolean {
  return ext(p, "Number") !== null;
}

/** "Charizard ex - 199/165" -> "Charizard ex"; sealed names are returned unchanged. */
export function cardDisplayName(p: TcgProduct): string {
  const num = ext(p, "Number");
  if (!num) return p.name;
  return p.name.replace(new RegExp(`\\s*-\\s*${num.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`), "").trim();
}

/** Sort key for collector numbers like "199/165", "TG01/TG30", "SV107/SV122". */
export function cardNumberKey(n: string): [string, number] {
  const first = n.split("/")[0];
  const m = /^([A-Za-z]*)\s*(\d+)/.exec(first);
  return m ? [m[1].toUpperCase(), Number(m[2])] : [first, 0];
}

/**
 * Fold TCGplayer sub-groups into their parent set. "SWSH09: Brilliant Stars
 * Trainer Gallery" (BRS:TG) belongs to "SWSH09: Brilliant Stars" (BRS), and
 * "Celebrations: Classic Collection" to "Celebrations".
 */
export function parentGroup(g: TcgGroup, all: readonly TcgGroup[]): TcgGroup {
  const abbr = g.abbreviation ?? "";
  if (abbr.includes(":")) {
    const parentAbbr = abbr.split(":")[0];
    const parent = all.find((x) => x.abbreviation === parentAbbr && x.categoryId === g.categoryId);
    if (parent) return parent;
  }
  const idx = g.name.lastIndexOf(": ");
  if (idx > 0) {
    const parentName = g.name.slice(0, idx);
    const parent = all.find((x) => x.name === parentName && x.categoryId === g.categoryId);
    if (parent) return parent;
  }
  // Sub-sets named "<Parent> Classic Collection" / "<Parent> Trainer Gallery" without a colon.
  const m = /^(.*)\s+(Classic Collection|Trainer Gallery|Galarian Gallery)$/i.exec(g.name);
  if (m) {
    const parent = all.find((x) => x.name === m[1] && x.categoryId === g.categoryId);
    if (parent) return parent;
  }
  return g;
}

/**
 * Groups that are real expansions rather than promos, decks, starter sets,
 * accessories or catch-all categories. Real sets always carry an abbreviation;
 * the catch-all groups (vending machine series, contests, fan clubs…) do not,
 * and TCGplayer gives them placeholder dates.
 */
const EXCLUDE = /promo|energies|energy|trainer kit|battle academy|build\s*&\s*battle|deck|league|mcdonald|poster|world championship|\bkit\b|collection box|\btin\b|starter|trainer box|special set|special box|classic|vending|contest|fan club|hobby fair|battle road|champion road|gym challenge|competition|box set|premium|pop series|first partner|miscellaneous|blister|exclusives|trick or trade|my first|prize pack|series cards/i;
export function isExpansionGroup(g: TcgGroup, since: Date, now = new Date()): boolean {
  if (!g.abbreviation) return false;
  if (!g.publishedOn) return false;
  const published = new Date(g.publishedOn);
  if (published < since) return false;
  if (published.getTime() > now.getTime() + 120 * 86_400_000) return false; // far-future placeholders
  return !EXCLUDE.test(g.name);
}

/** Human label for a printing name. */
export function variantLabel(v: string | null | undefined): string {
  if (!v) return "";
  return v === "Normal" ? "Non-holo" : v === "Holofoil" ? "Holo" : v;
}
