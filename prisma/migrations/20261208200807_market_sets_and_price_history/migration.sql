-- CreateEnum
CREATE TYPE "SetLanguage" AS ENUM ('EN', 'JA');

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "setId" TEXT,
ADD COLUMN     "ticker" TEXT;

-- CreateTable
CREATE TABLE "CardSet" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "series" TEXT,
    "language" "SetLanguage" NOT NULL DEFAULT 'EN',
    "releaseDate" TIMESTAMP(3),
    "summary" TEXT,
    "articleTitle" TEXT,
    "article" TEXT,
    "accentColor" TEXT NOT NULL DEFAULT '#22d3ee',
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CardSet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PriceRecord" (
    "id" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "source" TEXT NOT NULL DEFAULT 'admin',
    "note" TEXT,

    CONSTRAINT "PriceRecord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CardSet_slug_key" ON "CardSet"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "CardSet_code_key" ON "CardSet"("code");

-- CreateIndex
CREATE INDEX "PriceRecord_productId_recordedAt_idx" ON "PriceRecord"("productId", "recordedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Product_ticker_key" ON "Product"("ticker");

-- AddForeignKey
ALTER TABLE "PriceRecord" ADD CONSTRAINT "PriceRecord_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_setId_fkey" FOREIGN KEY ("setId") REFERENCES "CardSet"("id") ON DELETE SET NULL ON UPDATE CASCADE;

