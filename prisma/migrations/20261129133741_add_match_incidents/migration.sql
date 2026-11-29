-- CreateEnum
CREATE TYPE "MatchIncidentPlayerRole" AS ENUM ('MAIN', 'ASSIST', 'IN', 'OUT');

-- CreateTable
CREATE TABLE "MatchIncident" (
    "id" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "teamId" TEXT,
    "minute" INTEGER,
    "addedMinute" INTEGER,
    "period" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MatchIncident_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MatchIncidentPlayer" (
    "id" TEXT NOT NULL,
    "incidentId" TEXT NOT NULL,
    "playerId" TEXT NOT NULL,
    "role" "MatchIncidentPlayerRole" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MatchIncidentPlayer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MatchIncident_matchId_idx" ON "MatchIncident"("matchId");

-- CreateIndex
CREATE INDEX "MatchIncident_teamId_idx" ON "MatchIncident"("teamId");

-- CreateIndex
CREATE UNIQUE INDEX "MatchIncidentPlayer_incidentId_playerId_role_key" ON "MatchIncidentPlayer"("incidentId", "playerId", "role");

-- CreateIndex
CREATE INDEX "MatchIncidentPlayer_playerId_idx" ON "MatchIncidentPlayer"("playerId");

-- AddForeignKey
ALTER TABLE "MatchIncident" ADD CONSTRAINT "MatchIncident_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "Match"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchIncident" ADD CONSTRAINT "MatchIncident_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchIncidentPlayer" ADD CONSTRAINT "MatchIncidentPlayer_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "MatchIncident"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MatchIncidentPlayer" ADD CONSTRAINT "MatchIncidentPlayer_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
