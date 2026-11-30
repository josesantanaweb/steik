-- CreateEnum
CREATE TYPE "OddsQuoteStatus" AS ENUM ('ACTIVE', 'WITHDRAWN');

-- AlterEnum
ALTER TYPE "MarketType" ADD VALUE 'ASIAN_HANDICAP';
ALTER TYPE "MarketType" ADD VALUE 'BOTH_TEAMS_SCORE';
ALTER TYPE "MarketType" ADD VALUE 'EUROPEAN_HANDICAP';
ALTER TYPE "MarketType" ADD VALUE 'DRAW_NO_BET';
ALTER TYPE "MarketType" ADD VALUE 'CORRECT_SCORE';
ALTER TYPE "MarketType" ADD VALUE 'HALF_TIME_FULL_TIME';
ALTER TYPE "MarketType" ADD VALUE 'ODD_EVEN';

-- AlterTable
ALTER TABLE "MatchMarket" ALTER COLUMN "line" TYPE TEXT USING "line"::text;

-- AlterTable
ALTER TABLE "MatchMarketOption" DROP COLUMN "odds";

-- CreateTable
CREATE TABLE "Bookmaker" (
    "id" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "logo" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Bookmaker_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MatchOddsSnapshot" (
    "id" TEXT NOT NULL,
    "matchMarketId" TEXT NOT NULL,
    "capturedAt" TIMESTAMP(3) NOT NULL,
    "eventStatus" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MatchOddsSnapshot_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MatchOddsQuote" (
    "id" TEXT NOT NULL,
    "snapshotId" TEXT NOT NULL,
    "bookmakerId" TEXT NOT NULL,
    "optionId" TEXT NOT NULL,
    "odds" DECIMAL(8,2) NOT NULL,
    "status" "OddsQuoteStatus" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MatchOddsQuote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Bookmaker_externalId_key" ON "Bookmaker"("externalId");

-- CreateIndex
CREATE UNIQUE INDEX "MatchOddsSnapshot_matchMarketId_key" ON "MatchOddsSnapshot"("matchMarketId");

-- CreateIndex
CREATE UNIQUE INDEX "MatchOddsQuote_snapshotId_bookmakerId_optionId_key" ON "MatchOddsQuote"("snapshotId", "bookmakerId", "optionId");

-- CreateIndex
CREATE INDEX "MatchOddsQuote_bookmakerId_idx" ON "MatchOddsQuote"("bookmakerId");

-- CreateIndex
CREATE INDEX "MatchOddsQuote_optionId_idx" ON "MatchOddsQuote"("optionId");

-- AddForeignKey
ALTER TABLE "MatchOddsSnapshot" ADD CONSTRAINT "MatchOddsSnapshot_matchMarketId_fkey" FOREIGN KEY ("matchMarketId") REFERENCES "MatchMarket"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchOddsQuote" ADD CONSTRAINT "MatchOddsQuote_snapshotId_fkey" FOREIGN KEY ("snapshotId") REFERENCES "MatchOddsSnapshot"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchOddsQuote" ADD CONSTRAINT "MatchOddsQuote_bookmakerId_fkey" FOREIGN KEY ("bookmakerId") REFERENCES "Bookmaker"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchOddsQuote" ADD CONSTRAINT "MatchOddsQuote_optionId_fkey" FOREIGN KEY ("optionId") REFERENCES "MatchMarketOption"("id") ON DELETE CASCADE ON UPDATE CASCADE;
