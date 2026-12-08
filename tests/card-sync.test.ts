import { beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resetDb, seedDb, testPrisma } from "./db";
import { syncGroup, upsertSetFromGroup } from "@/server/market/sync";

/** Importer against a trimmed real TCGCSV dump of the 151 set, with fetch mocked. */
const fx = JSON.parse(readFileSync("tests/fixtures/tcgcsv-151.json", "utf8")) as { groups: unknown; products: { results: { productId: number }[] }; prices: { results: { productId: number; subTypeName: string; marketPrice?: number }[] } };

function mockFetch(overrides: Partial<typeof fx> = {}): typeof fetch {
  const data = { ...fx, ...overrides };
  return (async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url);
    expect((init?.headers as Record<string, string>)["user-agent"]).toMatch(/HonshuWheel/);
    const body = u.endsWith("/groups") ? data.groups : u.endsWith("/products") ? data.products : u.endsWith("/prices") ? data.prices : null;
    return new Response(JSON.stringify(body), { status: body ? 200 : 404, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
}

describe("card importer", () => {
  beforeAll(async () => { await resetDb(); seedDb(); });

  it("imports cards and sealed listings for a set, prices them and records history only on change", async () => {
    const set = await testPrisma.cardSet.findUniqueOrThrow({ where: { slug: "scarlet-violet-151" } });
    expect(set.tcgGroupId).toBe(23237);
    const r1 = await syncGroup(23237, mockFetch());
    expect(r1).toMatchObject({ products: 5, cards: 3, sealed: 2, created: 5 });
    const cards = await testPrisma.card.findMany({ where: { setId: set.id }, orderBy: { priceCents: "desc" } });
    const chase = cards.find((c) => c.number === "199/165")!;
    expect(chase.name).toBe("Charizard ex"); // number stripped from the name
    expect(chase.kind).toBe("CARD");
    expect(chase.rarity).toBe("Special Illustration Rare");
    expect(chase.priceCents).toBeGreaterThan(10_000);
    expect(chase.priceVariant).toBe("Holofoil");
    expect(chase.imageUrl).toMatch(/^https:\/\/tcgplayer-cdn/); // link only; rendering is gated by a setting
    expect(cards.find((c) => c.number === "006/165")?.imageUrl).toBeNull();
    expect(cards.find((c) => c.name === "151 Elite Trainer Box")?.kind).toBe("SEALED");
    expect(await testPrisma.cardPriceRecord.count()).toBe(r1.priced);

    // Second sync with identical prices: nothing new recorded.
    const r2 = await syncGroup(23237, mockFetch());
    expect(r2).toMatchObject({ created: 0, changed: 0 });
    expect(await testPrisma.cardPriceRecord.count()).toBe(r1.priced);

    // Price moves on the chase: one new record, current price updated.
    const bumped = { results: fx.prices.results.map((p) => (p.productId === chase.tcgplayerProductId && p.subTypeName === "Holofoil" ? { ...p, marketPrice: (p.marketPrice ?? 0) * 2 } : p)) };
    const r3 = await syncGroup(23237, mockFetch({ prices: bumped }));
    expect(r3.changed).toBe(1);
    const after = await testPrisma.card.findUniqueOrThrow({ where: { id: chase.id } });
    expect(after.priceCents).toBe(chase.priceCents! * 2);
    expect(await testPrisma.cardPriceRecord.count({ where: { cardId: chase.id } })).toBe(2);
  });

  it("links pre-existing sets without a TCGplayer id by code or name instead of duplicating them", async () => {
    // Simulate a production database seeded before the importer: strip the links.
    await testPrisma.cardSet.updateMany({ where: { slug: { in: ["evolving-skies", "ascended-heroes", "terastal-festival-ex"] } }, data: { tcgGroupId: null, ptcgoCode: null } });
    const evs = await upsertSetFromGroup({ groupId: 2848, name: "SWSH07: Evolving Skies", abbreviation: "EVS", publishedOn: "2021-08-27T00:00:00", categoryId: 3 });
    expect(evs.slug).toBe("evolving-skies"); // matched by code
    const ash = await upsertSetFromGroup({ groupId: 24541, name: "ME: Ascended Heroes", abbreviation: "ASC", publishedOn: "2026-01-30T00:00:00", categoryId: 3 });
    expect(ash.slug).toBe("ascended-heroes"); // code differs (ASH vs ASC): matched by name
    const tfx = await upsertSetFromGroup({ groupId: 23909, name: "SV8a: Terastal Fest ex", abbreviation: "SV8a", publishedOn: "2024-12-06T00:00:00", categoryId: 85 });
    expect(tfx.slug).toBe("terastal-festival-ex"); // matched through the name alias
    expect(await testPrisma.cardSet.count({ where: { slug: { startsWith: "evolving-skies" } } })).toBe(1);
  });

  it("registers unknown groups as new sets with clean names and unique codes", async () => {
    const g = { groupId: 999001, name: "SV07: Stellar Crown", abbreviation: "SCR", isSupplemental: false, publishedOn: "2024-09-13T00:00:00", categoryId: 3 };
    const s = await upsertSetFromGroup(g);
    expect(s).toMatchObject({ name: "Stellar Crown", code: "SCR", series: "Scarlet & Violet", language: "EN", tcgGroupId: 999001 });
    expect(s.releaseDate?.toISOString()).toBe("2024-09-13T00:00:00.000Z");
    // Same group again updates in place (no duplicate); a code clash gets a suffix.
    expect((await upsertSetFromGroup(g)).id).toBe(s.id);
    const clash = await upsertSetFromGroup({ ...g, groupId: 999002, name: "SV07: Stellar Crown Reprint", abbreviation: "SCR" });
    expect(clash.code).not.toBe("SCR");
    expect(clash.slug).not.toBe(s.slug);
    const jp = await upsertSetFromGroup({ groupId: 999003, name: "SV9: Battle Partners", abbreviation: "SV9", publishedOn: "2025-01-24T00:00:00", categoryId: 85 });
    expect(jp).toMatchObject({ language: "JA", series: "Japan", name: "Battle Partners" });
  });
});
