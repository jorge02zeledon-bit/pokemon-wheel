/**
 * Database seed.
 *
 * Creates the five launch wheels with their tiers and products, the default
 * blocked-state list, default settings and the bootstrap admin account.
 *
 * Idempotent and non-destructive: re-running creates anything missing (new
 * sets, products, settings) but never overwrites admin-edited names, values,
 * stock, articles or balances. All values here are STARTING values; the admin
 * panel is the source of truth after first run.
 *
 * Data lives in ./seed-data.ts. Run with: npm run db:seed
 */
import { PrismaClient, type ProductCategory } from "@prisma/client";
import { blockedStates, defaultSettings, products, wheels } from "./seed-data";
import { sets } from "./seed-sets";
import { hash } from "bcryptjs";
import { randomBytes, createHash } from "node:crypto";

const prisma = new PrismaClient();


async function main() {
  // Sanity-check odds before touching the database.
  for (const w of wheels) {
    const sum = w.tiers.reduce((a, t) => a + t.oddsBps, 0);
    if (sum !== 10_000) throw new Error(`Wheel ${w.slug}: odds sum to ${sum} bps, expected 10000`);
    for (const t of w.tiers) {
      for (const slug of t.products) {
        if (!products.some((p) => p.slug === slug)) throw new Error(`Wheel ${w.slug}: unknown product ${slug}`);
      }
    }
  }

  // Sets (market section): upsert by slug; articles are starting content.
  const setIds = new Map<string, string>();
  for (const [i, st] of sets.entries()) {
    const row = await prisma.cardSet.upsert({
      where: { slug: st.slug },
      create: {
        slug: st.slug, code: st.code, name: st.name, series: st.series, language: st.language, releaseDate: new Date(st.releaseDate),
        summary: st.summary, articleTitle: st.articleTitle, article: st.article, accentColor: st.accentColor, sortOrder: i, apiSetId: st.apiSetId, tcgGroupId: st.tcgGroupId,
      },
      update: { sortOrder: i, ...(st.apiSetId ? { apiSetId: st.apiSetId } : {}), ...(st.tcgGroupId ? { tcgGroupId: st.tcgGroupId } : {}) }, // never overwrite admin-edited set text or dates
    });
    setIds.set(st.slug, row.id);
  }

  // Market metadata (set + ticker) for products, keyed by product slug.
  const marketMeta = new Map<string, { setId: string; ticker: string; name: string; category: ProductCategory; valueCents: number }>();
  for (const st of sets) {
    for (const mp of st.products) {
      marketMeta.set(mp.slug, { setId: setIds.get(st.slug)!, ticker: `${st.code}-${mp.symbol}`, name: mp.name, category: mp.category, valueCents: mp.valueCents });
    }
  }

  // Products: upsert by slug. Stock is only set on create. A price record is
  // written on create and whenever the listed value changes.
  const productIds = new Map<string, string>();
  const allProducts = [
    ...products,
    ...[...marketMeta.entries()].filter(([slug]) => !products.some((p) => p.slug === slug)).map(([slug, m]) => ({ slug, name: m.name, category: m.category, valueCents: m.valueCents, stock: 0 })),
  ];
  for (const p of allProducts) {
    const meta = marketMeta.get(p.slug);
    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    const row = await prisma.product.upsert({
      where: { slug: p.slug },
      create: { ...p, setId: meta?.setId, ticker: meta?.ticker },
      // Existing products keep their admin-edited name, value and stock; the
      // seed only attaches market metadata that is still missing.
      update: { ...(existing?.setId ? {} : { setId: meta?.setId }), ...(existing?.ticker ? {} : { ticker: meta?.ticker }) },
    });
    if (!existing) {
      await prisma.priceRecord.create({ data: { productId: row.id, priceCents: p.valueCents, source: "seed", note: "Initial listing" } });
    }
    productIds.set(p.slug, row.id);
  }

  // Wheels and tiers: tiers are replaced wholesale per wheel on re-seed only
  // when the wheel has no spins yet (so the audit trail keeps valid tier ids).
  for (const [i, w] of wheels.entries()) {
    const wheel = await prisma.wheel.upsert({
      where: { slug: w.slug },
      create: {
        slug: w.slug, name: w.name, tagline: w.tagline, description: w.description,
        spinPriceCents: w.spinPriceCents, accentColor: w.accentColor, sortOrder: i,
      },
      update: { sortOrder: i }, // never overwrite admin-edited wheel text
    });

    const spinCount = await prisma.spin.count({ where: { wheelId: wheel.id } });
    const tierCount = await prisma.tier.count({ where: { wheelId: wheel.id } });
    if (tierCount > 0 && spinCount > 0) continue; // never rewrite a wheel with history
    if (tierCount > 0) await prisma.tier.deleteMany({ where: { wheelId: wheel.id } });

    for (const [j, t] of w.tiers.entries()) {
      await prisma.tier.create({
        data: {
          wheelId: wheel.id, name: t.name, rarity: t.rarity, oddsBps: t.oddsBps, color: t.color, sortOrder: j,
          products: { create: t.products.map((slug) => ({ productId: productIds.get(slug)! })) },
        },
      });
    }
  }

  // Legacy cleanup: the combined "Black Bolt & White Flare" set was split in two.
  const legacy = await prisma.cardSet.findUnique({ where: { slug: "black-bolt-white-flare" } });
  if (legacy) {
    for (const [slug, m] of marketMeta) {
      await prisma.product.updateMany({ where: { slug, setId: legacy.id }, data: { setId: m.setId } });
    }
    await prisma.product.updateMany({ where: { setId: legacy.id }, data: { setId: null } });
    await prisma.cardSet.delete({ where: { id: legacy.id } });
  }

  for (const s of blockedStates) {
    await prisma.blockedState.upsert({ where: { code: s.code }, create: s, update: {} });
  }

  for (const [key, value] of Object.entries(defaultSettings)) {
    await prisma.setting.upsert({ where: { key }, create: { key, value: value as object }, update: {} });
  }

  // Bootstrap admin.
  const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    const serverSeed = randomBytes(32).toString("hex");
    await prisma.user.upsert({
      where: { email: adminEmail },
      create: {
        email: adminEmail,
        passwordHash: await hash(adminPassword, 12),
        displayName: "Admin",
        role: "ADMIN",
        ageConfirmedAt: new Date(),
        clientSeed: randomBytes(16).toString("hex"),
        nextServerSeed: serverSeed,
        nextServerSeedHash: createHash("sha256").update(serverSeed).digest("hex"),
      },
      update: { role: "ADMIN" },
    });
    console.log(`Admin account ready: ${adminEmail}`);
  } else {
    console.warn("ADMIN_EMAIL / ADMIN_PASSWORD not set: no admin account created");
  }

  console.log(`Seeded ${allProducts.length} products, ${sets.length} sets, ${wheels.length} wheels, ${blockedStates.length} blocked states.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
