-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ReadingPassage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "examType" TEXT NOT NULL,
    "year" INTEGER NOT NULL DEFAULT 2024,
    "difficulty" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "questions" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_ReadingPassage" ("content", "createdAt", "difficulty", "examType", "id", "questions", "title") SELECT "content", "createdAt", "difficulty", "examType", "id", "questions", "title" FROM "ReadingPassage";
DROP TABLE "ReadingPassage";
ALTER TABLE "new_ReadingPassage" RENAME TO "ReadingPassage";
CREATE INDEX "ReadingPassage_examType_year_idx" ON "ReadingPassage"("examType", "year");
CREATE INDEX "ReadingPassage_examType_difficulty_idx" ON "ReadingPassage"("examType", "difficulty");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
