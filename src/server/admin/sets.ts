import { z } from "zod";
import { Prisma, SetLanguage } from "@prisma/client";
import { prisma } from "../db";
import { ValidationError } from "../engine/errors";
import { logAdminAction } from "./audit";

export const setDraftSchema = z.object({
  id: z.string().optional(),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug: lowercase letters, numbers and dashes").max(80),
  code: z.string().trim().regex(/^[A-Z0-9]{2,6}$/, "Code: 2-6 uppercase letters or digits"),
  name: z.string().trim().min(2).max(120),
  series: z.string().trim().max(80).optional().or(z.literal("")),
  language: z.enum(SetLanguage),
  releaseDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date as YYYY-MM-DD").optional().or(z.literal("")),
  summary: z.string().trim().max(300).optional().or(z.literal("")),
  articleTitle: z.string().trim().max(160).optional().or(z.literal("")),
  article: z.string().max(20000).optional().or(z.literal("")),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Use a hex colour"),
  isPublished: z.boolean(),
  sortOrder: z.number().int().min(0).max(9999),
  /** TCGplayer group id for the card importer (optional). */
  tcgGroupId: z.number().int().positive().nullable().optional(),
});

export async function listSetsForAdmin() {
  return prisma.cardSet.findMany({ orderBy: [{ releaseDate: "desc" }, { sortOrder: "asc" }], include: { _count: { select: { products: true, cards: true } } } });
}

export async function getSetForAdmin(id: string) {
  return prisma.cardSet.findUnique({ where: { id }, include: { products: { orderBy: { valueCents: "desc" } } } });
}

export async function saveSet(adminId: string, raw: unknown) {
  const d = setDraftSchema.parse(raw);
  const data = {
    slug: d.slug, code: d.code, name: d.name, series: d.series || null, language: d.language,
    releaseDate: d.releaseDate ? new Date(`${d.releaseDate}T00:00:00Z`) : null, summary: d.summary || null,
    articleTitle: d.articleTitle || null, article: d.article || null, accentColor: d.accentColor, isPublished: d.isPublished, sortOrder: d.sortOrder,
    ...(d.tcgGroupId !== undefined ? { tcgGroupId: d.tcgGroupId } : {}),
  };
  return prisma.$transaction(async (tx) => {
    const before = d.id ? await tx.cardSet.findUnique({ where: { id: d.id } }) : null;
    if (d.id && !before) throw new ValidationError("Set not found");
    try {
      const after = d.id ? await tx.cardSet.update({ where: { id: d.id }, data }) : await tx.cardSet.create({ data });
      await logAdminAction(tx, { adminId, action: d.id ? "set.update" : "set.create", entityType: "CardSet", entityId: after.id, before, after });
      return after;
    } catch (e) {
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new ValidationError("That slug, code or TCGplayer group id is already in use");
      throw e;
    }
  });
}

/** Record a dated price point (back-fill history). Does not change the current listed value. */
export async function recordPrice(adminId: string, productId: string, priceCents: number, recordedAt: Date, note: string) {
  if (!Number.isInteger(priceCents) || priceCents < 1) throw new ValidationError("Enter a price above $0");
  if (Number.isNaN(recordedAt.getTime()) || recordedAt > new Date()) throw new ValidationError("Enter a date in the past");
  return prisma.$transaction(async (tx) => {
    const rec = await tx.priceRecord.create({ data: { productId, priceCents, recordedAt, source: "admin", note: note.trim() || null } });
    await logAdminAction(tx, { adminId, action: "product.priceRecord", entityType: "Product", entityId: productId, after: { priceCents, recordedAt, note } });
    return rec;
  });
}
