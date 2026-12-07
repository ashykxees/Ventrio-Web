-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_CoachApplication" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "discordId" TEXT NOT NULL,
    "discordUsername" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "track" TEXT NOT NULL DEFAULT 'COACH',
    "position" TEXT NOT NULL,
    "experience" TEXT NOT NULL,
    "expertise" TEXT NOT NULL,
    "practicalExample" TEXT NOT NULL,
    "teachingPlan" TEXT NOT NULL,
    "feedbackApproach" TEXT NOT NULL,
    "availability" TEXT NOT NULL,
    "motivation" TEXT NOT NULL,
    "links" TEXT NOT NULL DEFAULT '',
    "status" TEXT NOT NULL DEFAULT 'SUBMITTED',
    "adminNotes" TEXT NOT NULL DEFAULT '',
    "decidedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "CoachApplication_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_CoachApplication" ("adminNotes", "availability", "createdAt", "decidedAt", "discordId", "discordUsername", "email", "experience", "expertise", "feedbackApproach", "id", "links", "motivation", "position", "practicalExample", "status", "teachingPlan", "updatedAt", "userId") SELECT "adminNotes", "availability", "createdAt", "decidedAt", "discordId", "discordUsername", "email", "experience", "expertise", "feedbackApproach", "id", "links", "motivation", "position", "practicalExample", "status", "teachingPlan", "updatedAt", "userId" FROM "CoachApplication";
DROP TABLE "CoachApplication";
ALTER TABLE "new_CoachApplication" RENAME TO "CoachApplication";
CREATE INDEX "CoachApplication_status_createdAt_idx" ON "CoachApplication"("status", "createdAt");
CREATE INDEX "CoachApplication_userId_track_createdAt_idx" ON "CoachApplication"("userId", "track", "createdAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

