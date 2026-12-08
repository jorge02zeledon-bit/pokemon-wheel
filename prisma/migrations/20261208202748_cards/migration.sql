-- AlterTable
ALTER TABLE "CardSet" ADD COLUMN     "apiSetId" TEXT,
ADD COLUMN     "cardCount" INTEGER,
ADD COLUMN     "cardsSyncedAt" TIMESTAMP(3),
ADD COLUMN     "ptcgoCode" TEXT;

-- CreateTable
CREATE TABLE "Card" (
    "id" TEXT NOT NULL,
    "setId" TEXT NOT NULL,
    "apiId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "number" TEXT NOT NULL,
    "rarity" TEXT,
    "supertype" TEXT NOT NULL,
    "subtypes" TEXT[],
    "artist" TEXT,
    "priceCents" INTEGER,
    "priceVariant" TEXT,
    "prices" JSONB,
    "pricedAt" TIMESTAMP(3),
    "tcgplayerUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Card_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CardPriceRecord" (
    "id" TEXT NOT NULL,
    "cardId" TEXT NOT NULL,
    "priceCents" INTEGER NOT NULL,
    "recordedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CardPriceRecord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Card_apiId_key" ON "Card"("apiId");

-- CreateIndex
CREATE INDEX "Card_setId_priceCents_idx" ON "Card"("setId", "priceCents");

-- CreateIndex
CREATE INDEX "Card_priceCents_idx" ON "Card"("priceCents");

-- CreateIndex
CREATE INDEX "CardPriceRecord_cardId_recordedAt_idx" ON "CardPriceRecord"("cardId", "recordedAt");

-- CreateIndex
CREATE UNIQUE INDEX "CardSet_apiSetId_key" ON "CardSet"("apiSetId");

-- AddForeignKey
ALTER TABLE "Card" ADD CONSTRAINT "Card_setId_fkey" FOREIGN KEY ("setId") REFERENCES "CardSet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CardPriceRecord" ADD CONSTRAINT "CardPriceRecord_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE CASCADE ON UPDATE CASCADE;

