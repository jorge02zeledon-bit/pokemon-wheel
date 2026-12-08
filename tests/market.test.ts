import { describe, expect, it } from "vitest";
import { changeOverDays, changeSinceListing, equalWeightIndex, formatPercent, priceAsOf, rangeOverDays, sparkline } from "@/lib/market";

const d = (daysAgo: number, now: Date) => new Date(now.getTime() - daysAgo * 86_400_000);

describe("market math", () => {
  const now = new Date("2026-06-01T00:00:00Z");
  const history = [
    { priceCents: 10000, at: d(100, now) }, // listed at $100
    { priceCents: 12000, at: d(40, now) },  // $120
    { priceCents: 11000, at: d(5, now) },   // $110
  ];

  it("reads the price in force at a point in time", () => {
    expect(priceAsOf(history, d(200, now))).toBeNull();
    expect(priceAsOf(history, d(50, now))).toBe(10000);
    expect(priceAsOf(history, d(10, now))).toBe(12000);
    expect(priceAsOf(history, now)).toBe(11000);
  });

  it("computes 7d / 30d / since-listing changes against the current value", () => {
    const current = 11500;
    expect(changeOverDays(history, current, 7, now)).toEqual({ deltaCents: -500, percent: expect.closeTo(-4.1667, 3), fromCents: 12000 });
    expect(changeOverDays(history, current, 30, now)).toEqual({ deltaCents: -500, percent: expect.closeTo(-4.1667, 3), fromCents: 12000 });
    expect(changeOverDays(history, current, 60, now).fromCents).toBe(10000);
    expect(changeOverDays(history, current, 365, now)).toEqual({ deltaCents: null, percent: null, fromCents: null }); // not listed then
    expect(changeSinceListing(history, current)).toEqual({ deltaCents: 1500, percent: 15, fromCents: 10000 });
    expect(changeSinceListing([], current).percent).toBeNull();
  });

  it("finds the 90-day range including the price carried into the window", () => {
    expect(rangeOverDays(history, 11500, 90, now)).toEqual({ highCents: 12000, lowCents: 10000 });
    expect(rangeOverDays(history, 13000, 30, now)).toEqual({ highCents: 13000, lowCents: 11000 });
  });

  it("samples a sparkline that ends on the current value and is null before listing", () => {
    const s = sparkline(history, 11500, 200, 5, now);
    expect(s).toHaveLength(5);
    // Samples at 200, 150, 100, 50 and 0 days ago.
    expect(s[0]).toBeNull(); // not listed yet
    expect(s[1]).toBeNull(); // still not listed
    expect(s[2]).toBe(10000); // listing day
    expect(s[3]).toBe(10000); // before the $120 update
    expect(s[4]).toBe(11500); // current value

  });

  it("equal-weight index averages member percentages onto a 1000 base and skips unknowns", () => {
    const idx = equalWeightIndex([{ deltaCents: 1, percent: 10, fromCents: 1 }, { deltaCents: 1, percent: -4, fromCents: 1 }, { deltaCents: null, percent: null, fromCents: null }]);
    expect(idx.members).toBe(2);
    expect(idx.percent).toBe(3);
    expect(idx.value).toBeCloseTo(1030);
    expect(equalWeightIndex([])).toEqual({ value: 1000, percent: null, members: 0 });
  });

  it("formats percentages with sign", () => {
    expect(formatPercent(12.34)).toBe("+12.3%");
    expect(formatPercent(-4)).toBe("−4.0%");
    expect(formatPercent(0)).toBe("0.0%");
    expect(formatPercent(null)).toBe("—");
  });
});
