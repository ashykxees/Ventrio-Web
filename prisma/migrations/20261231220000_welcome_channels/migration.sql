-- CreateTable
CREATE TABLE "WelcomeChannel" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "guildId" TEXT NOT NULL,
    "channelId" TEXT NOT NULL,
    "discordId" TEXT NOT NULL,
    "stage" INTEGER NOT NULL DEFAULT 0,
    "completedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "WelcomeChannel_channelId_key" ON "WelcomeChannel"("channelId");

-- CreateIndex
CREATE INDEX "WelcomeChannel_discordId_idx" ON "WelcomeChannel"("discordId");

-- CreateIndex
CREATE INDEX "WelcomeChannel_completedAt_createdAt_idx" ON "WelcomeChannel"("completedAt", "createdAt");
