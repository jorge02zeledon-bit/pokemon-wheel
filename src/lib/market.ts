/**
 * Pure market math shared by the server, the admin and tests.
 * Prices in cents; history points are { priceCents, at }.
 */
export interface PricePoint {
  priceCents: number;
  at: Date;
}

export interface PriceChange {
  /** Absolute change in cents, or null when no earlier reference exists. */
  deltaCents: number | null;
  /** Percentage change, or null when no earlier reference exists. */
  percent: number | null;
  /** The reference price used, or null. */
  fromCents: number | null;
}

const DAY = 86_400_000;

/**
 * Price as of `at`: the latest record at or before that time, or null when the
 * product was not listed yet.
 */
export function priceAsOf(history: readonly PricePoint[], at: Date): number | null {
  let best: PricePoint | null = null;
  for (const p of history) if (p.at <= at && (!best || p.at > best.at)) best = p;
  return best?.priceCents ?? null;
}

/** Change of `current` versus the price `days` ago. */
export function changeOverDays(history: readonly PricePoint[], current: number, days: number, now = new Date()): PriceChange {
  const from = priceAsOf(history, new Date(now.getTime() - days * DAY));
  if (from === null || from === 0) return { deltaCents: null, percent: null, fromCents: null };
  return { deltaCents: current - from, percent: ((current - from) / from) * 100, fromCents: from };
}

/** Change versus the first recorded price ("since listing"). */
export function changeSinceListing(history: readonly PricePoint[], current: number): PriceChange {
  if (history.length === 0) return { deltaCents: null, percent: null, fromCents: null };
  const first = history.reduce((a, b) => (b.at < a.at ? b : a));
  if (first.priceCents === 0) return { deltaCents: null, percent: null, fromCents: null };
  return { deltaCents: current - first.priceCents, percent: ((current - first.priceCents) / first.priceCents) * 100, fromCents: first.priceCents };
}

/** Highest and lowest recorded price within the last `days` (including current). */
export function rangeOverDays(history: readonly PricePoint[], current: number, days: number, now = new Date()) {
  const since = now.getTime() - days * DAY;
  const vals = history.filter((p) => p.at.getTime() >= since).map((p) => p.priceCents);
  const startRef = priceAsOf(history, new Date(since));
  if (startRef !== null) vals.push(startRef);
  vals.push(current);
  return { highCents: Math.max(...vals), lowCents: Math.min(...vals) };
}

/**
 * Sample a sparkline of `points` evenly spaced over the last `days`, using the
 * price in force at each sample time. Nulls before the listing date.
 */
export function sparkline(history: readonly PricePoint[], current: number, days: number, points = 30, now = new Date()): (number | null)[] {
  const out: (number | null)[] = [];
  const start = now.getTime() - days * DAY;
  for (let i = 0; i < points; i++) {
    const t = new Date(start + ((now.getTime() - start) * i) / (points - 1));
    out.push(i === points - 1 ? current : priceAsOf(history, t));
  }
  return out;
}

/**
 * Equal-weighted index: the mean of each member's percentage change over the
 * window, applied to a base of 1000. Members with no reference are skipped.
 */
export function equalWeightIndex(changes: readonly PriceChange[], base = 1000): { value: number; percent: number | null; members: number } {
  const pcts = changes.map((c) => c.percent).filter((p): p is number => p !== null);
  if (pcts.length === 0) return { value: base, percent: null, members: 0 };
  const avg = pcts.reduce((a, b) => a + b, 0) / pcts.length;
  return { value: base * (1 + avg / 100), percent: avg, members: pcts.length };
}

/** Format a percentage for display: "+12.3%", "−4.0%", "0.0%". */
export function formatPercent(p: number | null): string {
  if (p === null) return "—";
  const sign = p > 0 ? "+" : p < 0 ? "−" : "";
  return `${sign}${Math.abs(p).toFixed(1)}%`;
}
