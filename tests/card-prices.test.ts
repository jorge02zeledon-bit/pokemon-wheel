import { describe, expect, it } from "vitest";
import { cardDisplayName, cardNumberKey, headlinePriceCents, isCard, isExpansionGroup, parentGroup, type TcgGroup } from "@/lib/card-prices";
import { cleanSetName, defaultImportable } from "@/server/market/sync";

describe("TCGplayer price helpers", () => {
  it("headline price is the highest market price across printings, mid as fallback", () => {
    expect(headlinePriceCents([
      { productId: 1, subTypeName: "Normal", marketPrice: 0.5 },
      { productId: 1, subTypeName: "Reverse Holofoil", marketPrice: 3.2 },
      { productId: 1, subTypeName: "Holofoil", marketPrice: 3.2 },
    ])).toEqual({ cents: 320, variant: "Holofoil" }); // tie -> preferred printing
    expect(headlinePriceCents([{ productId: 1, subTypeName: "Normal", marketPrice: null, midPrice: 1.234 }])).toEqual({ cents: 123, variant: "Normal" });
    expect(headlinePriceCents([{ productId: 1, subTypeName: "Normal", marketPrice: 0 }])).toBeNull();
    expect(headlinePriceCents([])).toBeNull();
  });

  it("recognises cards by collector number and strips it from the name", () => {
    const card = { productId: 1, name: "Charizard ex - 199/165", groupId: 1, extendedData: [{ name: "Number", value: "199/165" }, { name: "Rarity", value: "Special Illustration Rare" }] };
    const sealed = { productId: 2, name: "151 Elite Trainer Box", groupId: 1, extendedData: [] };
    expect(isCard(card)).toBe(true);
    expect(isCard(sealed)).toBe(false);
    expect(cardDisplayName(card)).toBe("Charizard ex");
    expect(cardDisplayName(sealed)).toBe("151 Elite Trainer Box");
    expect(cardNumberKey("199/165")).toEqual(["", 199]);
    expect(cardNumberKey("TG01/TG30")).toEqual(["TG", 1]);
  });

  it("folds sub-groups into their parent set and filters non-expansions", () => {
    const groups: TcgGroup[] = [
      { groupId: 1, name: "SWSH09: Brilliant Stars", abbreviation: "BRS", publishedOn: "2022-02-25T00:00:00", categoryId: 3 },
      { groupId: 2, name: "SWSH09: Brilliant Stars Trainer Gallery", abbreviation: "BRS:TG", publishedOn: "2022-02-25T00:00:00", categoryId: 3 },
      { groupId: 3, name: "Celebrations", abbreviation: "CEL", publishedOn: "2021-10-08T00:00:00", categoryId: 3 },
      { groupId: 4, name: "Celebrations: Classic Collection", abbreviation: "CCC", publishedOn: "2021-10-08T00:00:00", categoryId: 3 },
      { groupId: 5, name: "SWSH: Sword & Shield Promo Cards", abbreviation: "PR-SW", publishedOn: "2020-02-07T00:00:00", categoryId: 3 },
      { groupId: 6, name: "Base Set", abbreviation: "BS", publishedOn: "1999-01-09T00:00:00", categoryId: 3 },
      { groupId: 7, name: "Battle Road", abbreviation: "", publishedOn: "2026-12-08T00:00:00", categoryId: 85 },
      { groupId: 8, name: "ex Starter Set Pikachu ex & Pawmot", abbreviation: "svC", publishedOn: "2023-03-24T00:00:00", categoryId: 85 },
      { groupId: 9, name: "ME09: Far Future", abbreviation: "FAR", publishedOn: "2028-01-01T00:00:00", categoryId: 3 },
      { groupId: 10, name: "30th Celebration", abbreviation: "30C", publishedOn: "2026-09-16T00:00:00", categoryId: 3 },
      { groupId: 11, name: "30th Celebration Classic Collection", abbreviation: "30C37", publishedOn: "2026-09-16T00:00:00", categoryId: 3 },
      { groupId: 12, name: "POP Series 3", abbreviation: "POP42", publishedOn: "2026-12-08T00:00:00", categoryId: 3 },
    ];
    const now = new Date("2026-12-08T00:00:00Z");
    expect(parentGroup(groups[1], groups).groupId).toBe(1);
    expect(parentGroup(groups[3], groups).groupId).toBe(3);
    expect(parentGroup(groups[0], groups).groupId).toBe(1);
    expect(isExpansionGroup(groups[4], new Date("2020-01-01"), now)).toBe(false); // promo
    expect(isExpansionGroup(groups[5], new Date("2020-01-01"), now)).toBe(false); // too old
    expect(isExpansionGroup(groups[6], new Date("2020-01-01"), now)).toBe(false); // no abbreviation (catch-all group)
    expect(isExpansionGroup(groups[7], new Date("2020-01-01"), now)).toBe(false); // starter deck
    expect(isExpansionGroup(groups[8], new Date("2020-01-01"), now)).toBe(false); // far-future placeholder
    expect(parentGroup(groups[10], groups).groupId).toBe(10); // "<Parent> Classic Collection" folds without a colon
    expect(defaultImportable(groups, new Date("2020-01-01"), now).map((g) => g.groupId).sort()).toEqual([1, 10, 3]);
    expect(cleanSetName("SV01: Scarlet & Violet Base Set")).toBe("Scarlet & Violet");
    expect(cleanSetName("SWSH: Crown Zenith")).toBe("Crown Zenith");
    expect(cleanSetName("Celebrations")).toBe("Celebrations");
    expect(cleanSetName("SV9a: Heat Wave Arena")).toBe("Heat Wave Arena");
  });
});
