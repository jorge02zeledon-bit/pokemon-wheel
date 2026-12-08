-- CreateEnum
CREATE TYPE "CardKind" AS ENUM ('CARD', 'SEALED');

-- AlterTable
ALTER TABLE "Card" ADD COLUMN     "kind" "CardKind" NOT NULL DEFAULT 'CARD',
ADD COLUMN     "tcgplayerProductId" INTEGER;

-- AlterTable
ALTER TABLE "CardSet" ADD COLUMN     "tcgGroupId" INTEGER;

-- CreateIndex
CREATE UNIQUE INDEX "Card_tcgplayerProductId_key" ON "Card"("tcgplayerProductId");

-- CreateIndex
CREATE UNIQUE INDEX "CardSet_tcgGroupId_key" ON "CardSet"("tcgGroupId");

