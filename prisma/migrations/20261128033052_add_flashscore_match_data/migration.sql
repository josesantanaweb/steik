-- CreateEnum
CREATE TYPE "MatchTeamSide" AS ENUM ('HOME', 'AWAY');

-- AlterTable
ALTER TABLE "Match" ADD COLUMN     "refereeCountry" TEXT,
ADD COLUMN     "refereeName" TEXT,
ADD COLUMN     "source" TEXT,
ADD COLUMN     "sourceExtractedAt" TIMESTAMP(3),
ADD COLUMN     "sourceSchemaVersion" INTEGER,
ADD COLUMN     "sourceStartTime" TEXT,
ADD COLUMN     "sourceStatus" TEXT,
ADD COLUMN     "sourceUrl" TEXT,
ADD COLUMN     "venueCity" TEXT,
ADD COLUMN     "venueName" TEXT;

-- AlterTable
ALTER TABLE "Team" ADD COLUMN     "externalUrl" TEXT;

-- CreateTable
CREATE TABLE "Player" (
    "id" TEXT NOT NULL,
    "externalId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Player_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MatchPlayer" (
    "id" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "side" "MatchTeamSide" NOT NULL,
    "position" TEXT,
    "photo" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MatchPlayer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MatchPlayerStatistic" (
    "id" TEXT NOT NULL,
    "matchPlayerId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "period" TEXT NOT NULL DEFAULT 'FULL_TIME',
    "value" DECIMAL(10,4),
    "completed" INTEGER,
    "attempts" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MatchPlayerStatistic_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MatchPlayerCapture" (
    "id" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "extractedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MatchPlayerCapture_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MatchStatistic" (
    "id" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "section" TEXT NOT NULL,
    "period" TEXT NOT NULL DEFAULT 'FULL_TIME',
    "value" DECIMAL(10,4),
    "completed" INTEGER,
    "attempts" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MatchStatistic_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Player_externalId_key" ON "Player"("externalId");

-- CreateIndex
CREATE INDEX "MatchPlayer_playerId_idx" ON "MatchPlayer"("playerId");

-- CreateIndex
CREATE INDEX "MatchPlayer_teamId_idx" ON "MatchPlayer"("teamId");

-- CreateIndex
CREATE UNIQUE INDEX "MatchPlayer_matchId_playerId_key" ON "MatchPlayer"("matchId", "playerId");

-- CreateIndex
CREATE INDEX "MatchPlayerStatistic_key_idx" ON "MatchPlayerStatistic"("key");

-- CreateIndex
CREATE UNIQUE INDEX "MatchPlayerStatistic_matchPlayerId_key_period_key" ON "MatchPlayerStatistic"("matchPlayerId", "key", "period");

-- CreateIndex
CREATE UNIQUE INDEX "MatchPlayerCapture_matchId_category_key" ON "MatchPlayerCapture"("matchId", "category");

-- CreateIndex
CREATE INDEX "MatchStatistic_teamId_key_idx" ON "MatchStatistic"("teamId", "key");

-- CreateIndex
CREATE UNIQUE INDEX "MatchStatistic_matchId_teamId_key_period_key" ON "MatchStatistic"("matchId", "teamId", "key", "period");

-- AddForeignKey
ALTER TABLE "MatchPlayer" ADD CONSTRAINT "MatchPlayer_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchPlayer" ADD CONSTRAINT "MatchPlayer_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchPlayer" ADD CONSTRAINT "MatchPlayer_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchPlayerStatistic" ADD CONSTRAINT "MatchPlayerStatistic_matchPlayerId_fkey" FOREIGN KEY ("matchPlayerId") REFERENCES "MatchPlayer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchPlayerCapture" ADD CONSTRAINT "MatchPlayerCapture_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchStatistic" ADD CONSTRAINT "MatchStatistic_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchStatistic" ADD CONSTRAINT "MatchStatistic_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;
