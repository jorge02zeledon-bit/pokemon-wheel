/**
 * Seed data for the Market section: expansions ("sets") with original
 * editorial articles, and the sealed products listed under each set.
 *
 * Prices are HonshuWheel LISTED VALUES in cents: staff estimates of typical
 * US market prices for sealed product at seed time, not a live feed. They are
 * editable in /admin, and every change is recorded in the price history that
 * drives the market charts. Articles are original commentary; no official
 * artwork, logos or card images are used anywhere.
 */
import { ProductCategory, SetLanguage } from "@prisma/client";

export interface MarketProductSeed {
  slug: string;
  name: string;
  category: ProductCategory;
  valueCents: number;
  /** Ticker suffix, e.g. "BB" => "EVS-BB". */
  symbol: string;
  stock?: number;
}

export interface SetSeed {
  slug: string;
  code: string;
  /** Pokémon TCG API set id, kept as a cross-reference. */
  apiSetId?: string;
  /** TCGplayer group id (via TCGCSV) for the card and price importer. */
  tcgGroupId?: number;
  name: string;
  series: string;
  language: SetLanguage;
  releaseDate: string; // YYYY-MM-DD
  summary: string;
  accentColor: string;
  articleTitle: string;
  article: string;
  products: MarketProductSeed[];
}

const P = ProductCategory;
const bb = (slug: string, name: string, v: number): MarketProductSeed => ({ slug, name, category: P.BOOSTER_BOX, valueCents: v, symbol: "BB" });
const etb = (slug: string, name: string, v: number): MarketProductSeed => ({ slug, name, category: P.ELITE_TRAINER_BOX, valueCents: v, symbol: "ETB" });
const pcetb = (slug: string, name: string, v: number): MarketProductSeed => ({ slug, name, category: P.ELITE_TRAINER_BOX, valueCents: v, symbol: "PCE" });
const pack = (slug: string, name: string, v: number): MarketProductSeed => ({ slug, name, category: P.BOOSTER_PACK, valueCents: v, symbol: "PK" });
const bundle = (slug: string, name: string, v: number): MarketProductSeed => ({ slug, name, category: P.BOOSTER_BUNDLE, valueCents: v, symbol: "BND" });
const prem = (slug: string, name: string, v: number, symbol = "UPC"): MarketProductSeed => ({ slug, name, category: P.PREMIUM_COLLECTION, valueCents: v, symbol });
const jbox = (slug: string, name: string, v: number): MarketProductSeed => ({ slug, name, category: P.JAPANESE_BOX, valueCents: v, symbol: "BB" });

export const sets: SetSeed[] = [
  // --------------------------------------------------------------- SWSH ---
  {
    slug: "evolving-skies", tcgGroupId: 2848, apiSetId: "swsh7", code: "EVS", name: "Evolving Skies", series: "Sword & Shield", language: "EN", releaseDate: "2021-08-27",
    summary: "The blue chip of modern sealed. Eeveelutions, alternate arts and a booster box that outran almost everything printed since.",
    accentColor: "#38bdf8",
    articleTitle: "Evolving Skies: how one Eevee set became the market's reserve currency",
    article: `When Evolving Skies released in August 2021 it looked like a strong but ordinary set: eight Eeveelution VMAX cards, dragons back in the game, and a print run cut short by the wider supply crunch of that year. What nobody priced in was the alternate-art Umbreon VMAX. Collectors nicknamed it "Moonbreon", and within a year it had become the single most wanted modern English card, dragging every sealed product in the set up with it.

Pull rates are the other half of the story. The alternate arts in Evolving Skies are famously stingy, so the only way to chase them at scale is to open a lot of packs. That turns booster boxes into a lottery ticket people are happy to pay a steep premium for, and it is why a box that retailed at roughly a hundred dollars now trades in the territory of a used car payment.

For sealed holders the set behaves like a reserve asset: it moves slowly, it rarely gives ground, and when the wider market wobbles, money tends to rotate into it rather than out. Elite Trainer Boxes and even single packs carry the same premium, which is why we run the Evolving Skies pack as the chase on our Pack Wheel and the box as the chase on the Premium Chase Wheel.

What would change the picture: an official reprint. The Pokémon Company has reprinted older Sword & Shield sets before, and Evolving Skies is the obvious candidate. Until that happens, this is the set everyone else is measured against.`,
    products: [bb("evolving-skies-booster-box", "Evolving Skies Booster Box", 220000), etb("evolving-skies-etb", "Evolving Skies Elite Trainer Box", 50000), pack("evolving-skies-booster-pack", "Evolving Skies Booster Pack", 4500)],
  },
  {
    slug: "brilliant-stars", tcgGroupId: 2948, apiSetId: "swsh9", code: "BRS", name: "Brilliant Stars", series: "Sword & Shield", language: "EN", releaseDate: "2022-02-25",
    summary: "The VSTAR debut with a Charizard V alternate art that keeps the whole set in demand.",
    accentColor: "#f59e0b",
    articleTitle: "Brilliant Stars: Charizard, Arceus and the quiet climb of a VSTAR set",
    article: `Brilliant Stars introduced the VSTAR mechanic to English players in early 2022 and brought with it the Trainer Gallery subset, a run of character-rare cards that gave the set unusual depth below the headline chase. The headline chase is not subtle: an alternate-art Charizard V that remains one of the most recognisable cards of the whole Sword & Shield era.

Sealed Brilliant Stars has been a steady climber rather than a rocket. Booster boxes drifted up for two years as supply thinned, and the set now sits comfortably in the second tier behind Evolving Skies. The Elite Trainer Box, with its Arceus theme, has aged well too.

On our wheels the Brilliant Stars pack is the rare tier of the Pack Wheel and the booster box is a rare-tier prize on the Premium Chase Wheel. If you are opening for the Charizard, know that the alternate arts here are easier to hit than in Evolving Skies, but still rare enough that a box is never a sure thing.`,
    products: [bb("brilliant-stars-booster-box", "Brilliant Stars Booster Box", 55000), etb("brilliant-stars-etb", "Brilliant Stars Elite Trainer Box", 18000), pack("brilliant-stars-booster-pack", "Brilliant Stars Booster Pack", 1600)],
  },
  {
    slug: "chilling-reign", tcgGroupId: 2807, apiSetId: "swsh6", code: "CRE", name: "Chilling Reign", series: "Sword & Shield", language: "EN", releaseDate: "2021-06-18",
    summary: "Calyrex, Galarian birds and some of the best alternate arts of 2021.",
    accentColor: "#a78bfa",
    articleTitle: "Chilling Reign: the set collectors came back for",
    article: `Chilling Reign landed in the middle of the 2021 boom, and at the time it was overshadowed by the sets on either side of it. Opening it now tells a different story. The alternate-art Shadow Rider Calyrex and Ice Rider Calyrex, the Galarian legendary birds and a Blaziken VMAX alternate art give the set one of the strongest art line-ups of its era.

Sealed supply dried up faster than expected because so much of it was opened during the boom. Booster boxes have been rising steadily for years and the set is now firmly a "collector's" set rather than one people open casually.`,
    products: [bb("chilling-reign-booster-box", "Chilling Reign Booster Box", 45000), etb("chilling-reign-etb", "Chilling Reign Elite Trainer Box", 15000), pack("chilling-reign-booster-pack", "Chilling Reign Booster Pack", 1400)],
  },
  {
    slug: "fusion-strike", tcgGroupId: 2906, apiSetId: "swsh8", code: "FST", name: "Fusion Strike", series: "Sword & Shield", language: "EN", releaseDate: "2021-11-12",
    summary: "The biggest Sword & Shield set by card count, carried by the Gengar VMAX alternate art.",
    accentColor: "#c084fc",
    articleTitle: "Fusion Strike: big set, one giant chase",
    article: `With more than 260 cards, Fusion Strike was the largest set of the Sword & Shield era, and for a long time that size worked against it: the chase was spread thin and the set was heavily printed. The exception is the alternate-art Gengar VMAX, a card that steadily became one of the most sought-after of the whole block, with Mew VMAX alternate art close behind.

Because supply was generous, Fusion Strike booster boxes stayed affordable longer than their neighbours. That has started to change as the print run finally works through the system, and the set is now a reasonable mid-priced way to chase a top-tier card.`,
    products: [bb("fusion-strike-booster-box", "Fusion Strike Booster Box", 30000), etb("fusion-strike-etb", "Fusion Strike Elite Trainer Box", 11000), pack("fusion-strike-booster-pack", "Fusion Strike Booster Pack", 800)],
  },
  {
    slug: "lost-origin", tcgGroupId: 3118, apiSetId: "swsh11", code: "LOR", name: "Lost Origin", series: "Sword & Shield", language: "EN", releaseDate: "2022-09-09",
    summary: "Giratina, the Lost Zone mechanic and an Aerodactyl alternate art that surprised everyone.",
    accentColor: "#64748b",
    articleTitle: "Lost Origin: the Giratina set grows into its reputation",
    article: `Lost Origin brought the Lost Zone back as a competitive mechanic and gave collectors an alternate-art Giratina V that quickly became the set's defining card. The Trainer Gallery subset continued the tradition from Brilliant Stars, and an Aerodactyl V alternate art became an unexpected fan favourite.

Sealed prices spent a year flat before climbing as Sword & Shield product left shelves for good. The set is now a solid second-tier holding: not Evolving Skies money, but consistently above its retail price with a chase card that keeps openers interested.`,
    products: [bb("lost-origin-booster-box", "Lost Origin Booster Box", 40000), etb("lost-origin-etb", "Lost Origin Elite Trainer Box", 13000), pack("lost-origin-booster-pack", "Lost Origin Booster Pack", 1100)],
  },
  {
    slug: "silver-tempest", tcgGroupId: 3170, apiSetId: "swsh12", code: "SIT", name: "Silver Tempest", series: "Sword & Shield", language: "EN", releaseDate: "2022-11-11",
    summary: "The Lugia set that closed out the Sword & Shield main line.",
    accentColor: "#e2e8f0",
    articleTitle: "Silver Tempest: Lugia's farewell to Sword & Shield",
    article: `The last mainline Sword & Shield expansion is anchored by an alternate-art Lugia V that collectors treat as the set's crown jewel, with Unown V and the Trainer Gallery adding depth. It was heavily printed at release and widely discounted in early 2023, which is exactly why patient sealed buyers did well: the discount era ended, supply thinned and prices normalised upward.

Today it is one of the more accessible Sword & Shield booster boxes, which makes it a popular "open for fun" set with a real chase on top.`,
    products: [bb("silver-tempest-booster-box", "Silver Tempest Booster Box", 35000), etb("silver-tempest-etb", "Silver Tempest Elite Trainer Box", 11000), pack("silver-tempest-booster-pack", "Silver Tempest Booster Pack", 900)],
  },
  {
    slug: "crown-zenith", tcgGroupId: 17688, apiSetId: "swsh12pt5", code: "CRZ", name: "Crown Zenith", series: "Sword & Shield", language: "EN", releaseDate: "2023-01-20",
    summary: "A special set with no booster boxes, a Galarian Gallery of 70 art cards, and the best pull rates of its era.",
    accentColor: "#fbbf24",
    articleTitle: "Crown Zenith: the special set that made pulling fun again",
    article: `Crown Zenith was released as a special set, which means no booster boxes: packs came only in Elite Trainer Boxes, tins and collection boxes. Its Galarian Gallery subset packed 70 full-art cards into one place, and generous pull rates made opening it genuinely enjoyable rather than a grind.

That structure matters for sealed. Because there is no box to buy, the Elite Trainer Box is the standard unit, and the Pokémon Center exclusive version with its extra pack commands a clear premium. Crown Zenith ETBs have become one of the most reliable modern sealed holdings precisely because the format limits how much product exists.`,
    products: [pcetb("crown-zenith-pokemon-center-etb", "Crown Zenith Pokémon Center Elite Trainer Box", 28000), etb("crown-zenith-etb", "Crown Zenith Elite Trainer Box", 20000), pack("crown-zenith-booster-pack", "Crown Zenith Booster Pack", 1400)],
  },
  {
    slug: "celebrations", tcgGroupId: 2867, apiSetId: "cel25", code: "CEL", name: "Celebrations", series: "Sword & Shield", language: "EN", releaseDate: "2021-10-08",
    summary: "The 25th anniversary set, reprinting Base Set Charizard and other classics.",
    accentColor: "#f472b6",
    articleTitle: "Celebrations: a birthday party that never really ended",
    article: `Pokémon's 25th anniversary set packed a Classic Collection of reprinted icons, including the Base Set Charizard, into small four-card packs sold only in special products. Supply was enormous, and for a while Celebrations was everywhere.

Time has been kinder to it than the initial glut suggested. The Ultra-Premium Collection with its metal cards is the trophy product, Elite Trainer Boxes have crept up, and the Classic Collection cards keep the set relevant to collectors who never bought in originally.`,
    products: [prem("celebrations-ultra-premium-collection", "Celebrations Ultra-Premium Collection", 40000), etb("celebrations-etb", "Celebrations Elite Trainer Box", 15000), pack("celebrations-booster-pack", "Celebrations Booster Pack", 1000)],
  },
  // ----------------------------------------------------------------- SV ---
  {
    slug: "scarlet-violet-base", tcgGroupId: 22873, apiSetId: "sv1", code: "SVI", name: "Scarlet & Violet", series: "Scarlet & Violet", language: "EN", releaseDate: "2023-03-31",
    summary: "The first Paldea set, silver borders and the new ex era.",
    accentColor: "#ef4444",
    articleTitle: "Scarlet & Violet: the set that changed the border",
    article: `The Scarlet & Violet base set introduced silver borders, Pokémon ex, Special Illustration Rares and the Tera mechanic to English cards. Miriam's Special Illustration Rare became the breakout chase, with Koraidon and Miraidon ex headlining the box art.

As the first set of a new block it was printed in huge numbers, and sealed prices reflect that: this is an affordable set to open, with a strong "current set" booster box that we use in the common tier of the Premium Chase Wheel.`,
    products: [bb("scarlet-violet-base-booster-box", "Scarlet & Violet Booster Box", 15000), etb("scarlet-violet-base-etb", "Scarlet & Violet Elite Trainer Box", 6000), pack("scarlet-violet-base-booster-pack", "Scarlet & Violet Booster Pack", 500)],
  },
  {
    slug: "obsidian-flames", tcgGroupId: 23228, apiSetId: "sv3", code: "OBF", name: "Obsidian Flames", series: "Scarlet & Violet", language: "EN", releaseDate: "2023-08-11",
    summary: "Tera Charizard ex arrives, and the whole set follows it.",
    accentColor: "#f97316",
    articleTitle: "Obsidian Flames: a Charizard set with a long tail",
    article: `Obsidian Flames gave the Scarlet & Violet era its first Charizard ex, a dark-type Tera version whose Special Illustration Rare is the chase of the set and one of the defining cards of the block. Tyranitar, Dragonite and Eiscue ex round out a strong line-up.

Sealed supply was healthy, so prices stayed near retail through 2024. The set has started to firm up as print runs ended and the Charizard kept its appeal; it is a sensible mid-priced box for anyone chasing a marquee card.`,
    products: [bb("obsidian-flames-booster-box", "Obsidian Flames Booster Box", 17000), etb("obsidian-flames-etb", "Obsidian Flames Elite Trainer Box", 7000), pack("obsidian-flames-booster-pack", "Obsidian Flames Booster Pack", 600)],
  },
  {
    slug: "scarlet-violet-151", tcgGroupId: 23237, apiSetId: "sv3pt5", code: "MEW", name: "Scarlet & Violet 151", series: "Scarlet & Violet", language: "EN", releaseDate: "2023-09-22",
    summary: "All 151 original Pokémon in one special set. The nostalgia trade, bottled.",
    accentColor: "#fbbf24",
    articleTitle: "151: nostalgia as an asset class",
    article: `Scarlet & Violet 151 took the original Kanto Pokédex and gave every one of the first 151 Pokémon a modern card, topped with Special Illustration Rares for Charizard ex, Mew ex and the Kanto starters. As a special set it has no booster boxes; packs come in Elite Trainer Boxes, Booster Bundles, the Ultra-Premium Collection and various tins and boxes.

That combination of universal appeal and restricted formats made 151 the most consistently sold-out product of the Scarlet & Violet era. Prices for the Elite Trainer Box and Ultra-Premium Collection sit well above retail even after multiple restocks, and the Pokémon Center exclusive ETB carries a premium of its own.

On our wheels the 151 ETB is the chase prize of the Tin & Collection Wheel and a rare-tier prize on the ETB Wheel, and the Pokémon Center ETB sits in the uncommon tier of the Premium Chase Wheel.`,
    products: [prem("sv-151-ultra-premium-collection", "Scarlet & Violet 151 Ultra-Premium Collection", 25000), pcetb("sv-151-pokemon-center-etb", "Scarlet & Violet 151 Pokémon Center Elite Trainer Box", 20000), etb("sv-151-etb", "Scarlet & Violet 151 Elite Trainer Box", 14000), bundle("sv-151-booster-bundle", "Scarlet & Violet 151 Booster Bundle", 7000), pack("sv-151-booster-pack", "Scarlet & Violet 151 Booster Pack", 1100)],
  },
  {
    slug: "paldean-fates", tcgGroupId: 23353, apiSetId: "sv4pt5", code: "PAF", name: "Paldean Fates", series: "Scarlet & Violet", language: "EN", releaseDate: "2024-01-26",
    summary: "Shiny Pokémon return in a special set with no booster boxes.",
    accentColor: "#22d3ee",
    articleTitle: "Paldean Fates: the shiny set collectors hoarded",
    article: `Paldean Fates revived the shiny-vault formula: a special set, no booster boxes, and more than a hundred shiny Pokémon including a shiny Charizard ex Special Illustration Rare. Elite Trainer Boxes and Booster Bundles were the main ways to get packs, which kept supply tight relative to the hype.

Like other special sets, its sealed products sit above retail and have held there, with the ETB the obvious unit to watch.`,
    products: [etb("paldean-fates-etb", "Paldean Fates Elite Trainer Box", 11000), bundle("paldean-fates-booster-bundle", "Paldean Fates Booster Bundle", 6000), pack("paldean-fates-booster-pack", "Paldean Fates Booster Pack", 1200)],
  },
  {
    slug: "temporal-forces", tcgGroupId: 23381, apiSetId: "sv5", code: "TEF", name: "Temporal Forces", series: "Scarlet & Violet", language: "EN", releaseDate: "2024-03-22",
    summary: "Ancient and Future Pokémon, ACE SPEC cards and a solid mid-era box.",
    accentColor: "#60a5fa",
    articleTitle: "Temporal Forces: the quiet workhorse of 2024",
    article: `Temporal Forces continued the Paradox Pokémon theme with Iron Crown ex, Walking Wake ex and the return of ACE SPEC cards. It was never a hype set, which has made it one of the steadier booster boxes of the block: close to retail, widely available, and a fair way to open packs without paying a nostalgia premium.`,
    products: [bb("temporal-forces-booster-box", "Temporal Forces Booster Box", 14000), etb("temporal-forces-etb", "Temporal Forces Elite Trainer Box", 6000), pack("temporal-forces-booster-pack", "Temporal Forces Booster Pack", 500)],
  },
  {
    slug: "twilight-masquerade", tcgGroupId: 23473, apiSetId: "sv6", code: "TWM", name: "Twilight Masquerade", series: "Scarlet & Violet", language: "EN", releaseDate: "2024-05-24",
    summary: "Ogerpon's masks and a Greninja ex Special Illustration Rare that carries the set.",
    accentColor: "#34d399",
    articleTitle: "Twilight Masquerade: a Greninja and four masks",
    article: `Twilight Masquerade introduced Ogerpon ex in all four mask forms, but the card everyone chases is the Greninja ex Special Illustration Rare, a fan-favourite Pokémon in a dramatic full-bleed illustration. Supply was generous and the box stayed near retail for most of its life, which makes it a popular choice for players and casual openers.`,
    products: [bb("twilight-masquerade-booster-box", "Twilight Masquerade Booster Box", 15000), etb("twilight-masquerade-etb", "Twilight Masquerade Elite Trainer Box", 6500), pack("twilight-masquerade-booster-pack", "Twilight Masquerade Booster Pack", 500)],
  },
  {
    slug: "surging-sparks", tcgGroupId: 23651, apiSetId: "sv8", code: "SSP", name: "Surging Sparks", series: "Scarlet & Violet", language: "EN", releaseDate: "2024-11-08",
    summary: "The Pikachu ex set, and the moment Scarlet & Violet sealed started to run hot.",
    accentColor: "#facc15",
    articleTitle: "Surging Sparks: when the current era caught fire",
    article: `Surging Sparks arrived in November 2024 with a Pikachu ex Special Illustration Rare and a Latias ex illustration that quickly became two of the most wanted modern cards. It also landed just as demand for sealed Pokémon surged across the board, and the set sold out repeatedly.

Booster boxes have traded well above retail since, and the set is a good example of a "current era" product that behaves more like a collector set.`,
    products: [bb("surging-sparks-booster-box", "Surging Sparks Booster Box", 19000), etb("surging-sparks-etb", "Surging Sparks Elite Trainer Box", 7500), pack("surging-sparks-booster-pack", "Surging Sparks Booster Pack", 600)],
  },
  {
    slug: "prismatic-evolutions", tcgGroupId: 23821, apiSetId: "sv8pt5", code: "PRE", name: "Prismatic Evolutions", series: "Scarlet & Violet", language: "EN", releaseDate: "2025-01-17",
    summary: "The Eevee special set. Nine Eeveelution Special Illustration Rares and the most chased product of 2025.",
    accentColor: "#e879f9",
    articleTitle: "Prismatic Evolutions: the Eevee set that broke restocks",
    article: `Prismatic Evolutions is a special set built around Eevee and its evolutions, with Special Illustration Rares for every Eeveelution and an Umbreon ex that inherited the "Moonbreon" hype of Evolving Skies. No booster boxes exist; packs come in Elite Trainer Boxes, Booster Bundles, the Super-Premium Collection, Surprise Boxes and tins.

Demand overwhelmed every restock through 2025. The Pokémon Center exclusive ETB, the standard ETB and the Super-Premium Collection all trade far above retail, and Booster Bundles became a market of their own. We feature the ETB as a rare-tier prize on the ETB Wheel, the Pokémon Center ETB in the uncommon tier of the Premium Chase Wheel and the Super-Premium Collection as a rare-tier prize there.

The risk to watch is simple: The Pokémon Company has said it will keep printing popular products, and Prismatic Evolutions is the most popular of all. Prices here are more sensitive to restock news than any other set in the market.`,
    products: [prem("prismatic-evolutions-super-premium-collection", "Prismatic Evolutions Super Premium Collection", 55000, "SPC"), pcetb("prismatic-evolutions-pokemon-center-etb", "Prismatic Evolutions Pokémon Center Elite Trainer Box", 20000), etb("prismatic-evolutions-etb", "Prismatic Evolutions Elite Trainer Box", 15000), bundle("prismatic-evolutions-booster-bundle", "Prismatic Evolutions Booster Bundle", 9000), pack("prismatic-evolutions-booster-pack", "Prismatic Evolutions Booster Pack", 1100)],
  },
  {
    slug: "journey-together", tcgGroupId: 24073, apiSetId: "sv9", code: "JTG", name: "Journey Together", series: "Scarlet & Violet", language: "EN", releaseDate: "2025-03-28",
    summary: "Owner's Pokémon return: N's Zoroark, Lillie's Clefairy and friends.",
    accentColor: "#a3e635",
    articleTitle: "Journey Together: trainers get their Pokémon back",
    article: `Journey Together revived the owner's Pokémon concept, with N's Zoroark ex and Lillie's Clefairy ex among the Special Illustration Rares that drove the set. It released into a hot market and sold through quickly, keeping booster boxes above retail.`,
    products: [bb("journey-together-booster-box", "Journey Together Booster Box", 17000), etb("journey-together-etb", "Journey Together Elite Trainer Box", 7000), pack("journey-together-booster-pack", "Journey Together Booster Pack", 600)],
  },
  {
    slug: "destined-rivals", tcgGroupId: 24269, apiSetId: "sv10", code: "DRI", name: "Destined Rivals", series: "Scarlet & Violet", language: "EN", releaseDate: "2025-05-30",
    summary: "Team Rocket is back, with Mewtwo ex leading one of the strongest art sets of the era.",
    accentColor: "#f87171",
    articleTitle: "Destined Rivals: Team Rocket's return pays off",
    article: `Destined Rivals paired owner's Pokémon with a full Team Rocket theme. Team Rocket's Mewtwo ex and Ethan's Ho-Oh ex headline a set collectors rate among the best-looking of the block, and it was among the fastest-selling releases of 2025. Booster boxes and Elite Trainer Boxes both opened above retail and have mostly stayed there.`,
    products: [bb("destined-rivals-booster-box", "Destined Rivals Booster Box", 20000), etb("destined-rivals-etb", "Destined Rivals Elite Trainer Box", 8000), pack("destined-rivals-booster-pack", "Destined Rivals Booster Pack", 700)],
  },
  {
    slug: "black-bolt", tcgGroupId: 24325, apiSetId: "zsv10pt5", code: "BLK", name: "Black Bolt", series: "Scarlet & Violet", language: "EN", releaseDate: "2025-07-18",
    summary: "One half of the Unova pair: Zekrom leads a special set with no booster boxes.",
    accentColor: "#60a5fa",
    articleTitle: "Black Bolt: Zekrom's half of the Unova reunion",
    article: `Black Bolt released alongside White Flare as a pair of special sets revisiting the Unova region, with Zekrom at the top of its chase list and a full illustration-rare treatment of Unova Pokémon. With no booster boxes, the Elite Trainer Box and Booster Bundle are the units that matter, and both have traded above retail since launch. Collectors tend to buy the two sets together, so their prices move in step.`,
    products: [etb("black-bolt-etb", "Black Bolt Elite Trainer Box", 9000), bundle("black-bolt-booster-bundle", "Black Bolt Booster Bundle", 4500)],
  },
  {
    slug: "white-flare", tcgGroupId: 24326, apiSetId: "rsv10pt5", code: "WHT", name: "White Flare", series: "Scarlet & Violet", language: "EN", releaseDate: "2025-07-18",
    summary: "The other half of the Unova pair: Reshiram's set, also without booster boxes.",
    accentColor: "#fb7185",
    articleTitle: "White Flare: Reshiram's half of the Unova reunion",
    article: `White Flare is the mirror of Black Bolt: a special set with Reshiram as its headline chase, the same illustration-rare treatment of the Unova Pokédex and the same product line-up of Elite Trainer Boxes and Booster Bundles. Victini and the Unova starters give it a slightly different set of fan favourites, but in sealed terms the two sets are twins and have priced accordingly.`,
    products: [etb("white-flare-etb", "White Flare Elite Trainer Box", 9000), bundle("white-flare-booster-bundle", "White Flare Booster Bundle", 4500)],
  },
  {
    slug: "mega-evolution", tcgGroupId: 24380, apiSetId: "me1", code: "MEG", name: "Mega Evolution", series: "Mega Evolution", language: "EN", releaseDate: "2025-09-26",
    summary: "A new block begins. Mega Pokémon ex return after a decade away.",
    accentColor: "#fb923c",
    articleTitle: "Mega Evolution: the new block, priced like a current set",
    article: `Mega Evolution opened a new block in September 2025 and brought Mega Pokémon ex back for the first time since the XY era, with Mega Lucario ex and Mega Gardevoir ex among the early favourites. As the first set of a block it was printed heavily, and sealed sits close to retail: a good "current box" with upside only if a breakout chase card emerges.`,
    products: [bb("mega-evolution-booster-box", "Mega Evolution Booster Box", 17000), etb("mega-evolution-etb", "Mega Evolution Elite Trainer Box", 6500), pack("mega-evolution-booster-pack", "Mega Evolution Booster Pack", 500)],
  },
  {
    slug: "ascended-heroes", tcgGroupId: 24541, code: "ASH", name: "Ascended Heroes", series: "Mega Evolution", language: "EN", releaseDate: "2026-01-30",
    summary: "The latest English expansion, still in print and still finding its price.",
    accentColor: "#2dd4bf",
    articleTitle: "Ascended Heroes: a fresh set and an open question",
    article: `Ascended Heroes is the most recent English expansion in our market, and like every new set its sealed price is still being discovered. Early demand for the Elite Trainer Box has been strong enough that we run it as the uncommon tier on our ETB Wheel. Treat prices here as provisional: the first months after release are when restocks are most frequent and prices move the most.`,
    products: [bb("ascended-heroes-booster-box", "Ascended Heroes Booster Box", 18000), etb("ascended-heroes-etb", "Ascended Heroes Elite Trainer Box", 11200), pack("ascended-heroes-booster-pack", "Ascended Heroes Booster Pack", 600)],
  },
  // ------------------------------------------------------------- JAPAN ---
  {
    slug: "vmax-climax", tcgGroupId: 23644, code: "VMC", name: "VMAX Climax", series: "Sword & Shield (Japan)", language: "JA", releaseDate: "2021-12-03",
    summary: "The Japanese high-class set that put character rares on the map.",
    accentColor: "#fbbf24",
    articleTitle: "VMAX Climax: the high-class set with a second life",
    article: `VMAX Climax was a Japanese "high class" set: every pack guaranteed a hit, and its Character Rare and Character Super Rare cards, which pair a Pokémon with its trainer, became a collector obsession. The Umbreon VMAX Character Super Rare is the standout.

Japanese boxes are smaller and cheaper than English ones, which makes VMAX Climax one of the most accessible ways to open a premium set with a top-tier chase. Its price has climbed steadily as supply thinned, and it is the chase prize on our Japanese Box Wheel.`,
    products: [jbox("jp-vmax-climax-box", "VMAX Climax Booster Box (Japanese)", 23100)],
  },
  {
    slug: "vstar-universe", tcgGroupId: 23645, code: "VSU", name: "VSTAR Universe", series: "Sword & Shield (Japan)", language: "JA", releaseDate: "2022-12-02",
    summary: "The Japanese source of Crown Zenith's art cards.",
    accentColor: "#a78bfa",
    articleTitle: "VSTAR Universe: where Crown Zenith's gallery was born",
    article: `VSTAR Universe is the Japanese high-class set whose art rares became the Galarian Gallery in English Crown Zenith. Guaranteed hits per pack, dense art-rare line-ups and a Giratina V alternate art keep it in demand, and the box remains one of the best value Japanese high-class products.`,
    products: [jbox("jp-vstar-universe-box", "VSTAR Universe Booster Box (Japanese)", 14000)],
  },
  {
    slug: "shiny-treasure-ex", tcgGroupId: 23601, code: "STX", name: "Shiny Treasure ex", series: "Scarlet & Violet (Japan)", language: "JA", releaseDate: "2023-12-01",
    summary: "Japan's shiny high-class set, the source of Paldean Fates.",
    accentColor: "#22d3ee",
    articleTitle: "Shiny Treasure ex: the shiny vault, Japanese edition",
    article: `Shiny Treasure ex is the Japanese high-class set behind English Paldean Fates, with a huge run of shiny Pokémon and a shiny Charizard ex at the top. Guaranteed hits and a reasonable box price make it a popular opener's set, and the uncommon tier on our Japanese Box Wheel.`,
    products: [jbox("jp-shiny-treasure-ex-box", "Shiny Treasure ex Booster Box (Japanese)", 9000)],
  },
  {
    slug: "terastal-festival-ex", tcgGroupId: 23909, code: "TFX", name: "Terastal Festival ex", series: "Scarlet & Violet (Japan)", language: "JA", releaseDate: "2024-12-06",
    summary: "The high-class set behind Prismatic Evolutions, with the Eeveelution art rares.",
    accentColor: "#e879f9",
    articleTitle: "Terastal Festival ex: the Eevee cards, before the Eevee set",
    article: `Terastal Festival ex is the Japanese high-class set whose Eeveelution art rares and Umbreon ex went on to anchor English Prismatic Evolutions. It sold out across Japan at release and has stayed well above its original price. For anyone priced out of the English product, it is the direct route to the same cards, and it sits in the rare tier of our Japanese Box Wheel.`,
    products: [jbox("jp-terastal-festival-ex-box", "Terastal Festival ex Booster Box (Japanese)", 14000)],
  },
  {
    slug: "mega-dream-ex", tcgGroupId: 24499, code: "MDX", name: "MEGA Dream ex", series: "Mega Evolution (Japan)", language: "JA", releaseDate: "2025-11-28",
    summary: "The Japanese high-class set for the Mega Evolution era.",
    accentColor: "#fb923c",
    articleTitle: "MEGA Dream ex: the Mega era gets its high-class set",
    article: `MEGA Dream ex is the high-class set of the Mega Evolution block in Japan, with guaranteed hits in every pack and a deep run of Mega Pokémon ex art rares. It is recent enough that its price is still settling, and it shares the uncommon tier of our Japanese Box Wheel with Shiny Treasure ex.`,
    products: [jbox("jp-mega-dream-ex-box", "MEGA Dream ex Booster Box (Japanese)", 9000)],
  },
  {
    slug: "japanese-main-expansions", code: "JPX", name: "Current Japanese Expansions", series: "Mega Evolution (Japan)", language: "JA", releaseDate: "2025-09-26",
    summary: "In-print Japanese main-series booster boxes.",
    accentColor: "#f87171",
    articleTitle: "Current Japanese expansions: the everyday box",
    article: `Japanese main-series sets release more often than English ones and are printed to demand, which keeps in-print booster boxes close to their retail price. They are the workhorse of the Japanese market and the common tier of our Japanese Box Wheel: affordable, plentiful and a good way to open the newest cards months before they reach English.`,
    products: [jbox("jp-current-main-expansion-box", "Current Japanese Main Expansion Booster Box", 6500)],
  },
];
