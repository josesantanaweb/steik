-- AlterTable
ALTER TABLE "Match" ADD COLUMN "homeHalfTimeScore" INTEGER,
ADD COLUMN "awayHalfTimeScore" INTEGER;

-- AlterTable
ALTER TABLE "Team" DROP COLUMN "externalUrl";

-- DropTable
DROP TABLE "MatchPlayerCapture";
