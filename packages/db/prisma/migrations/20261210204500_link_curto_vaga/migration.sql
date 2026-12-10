-- AlterTable: adiciona código curto único para link curto e rota pública de vagas confidenciais (#14)
ALTER TABLE "jobs" ADD COLUMN "shortCode" TEXT;

UPDATE "jobs"
SET "shortCode" = substr(md5("id"), 1, 8)
WHERE "shortCode" IS NULL;

ALTER TABLE "jobs" ALTER COLUMN "shortCode" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "jobs_shortCode_key" ON "jobs"("shortCode");
