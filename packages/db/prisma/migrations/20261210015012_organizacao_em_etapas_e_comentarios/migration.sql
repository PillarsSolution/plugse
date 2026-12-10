-- Etapas e comentários passam a ter organizationId (filtro automático por empresa, issue #7).
-- Preenche a partir da vaga e da candidatura antes de tornar obrigatório.
ALTER TABLE "pipeline_stages" ADD COLUMN "organizationId" TEXT;
UPDATE "pipeline_stages" s SET "organizationId" = j."organizationId" FROM "jobs" j WHERE j."id" = s."jobId";
ALTER TABLE "pipeline_stages" ALTER COLUMN "organizationId" SET NOT NULL;

ALTER TABLE "application_comments" ADD COLUMN "organizationId" TEXT;
UPDATE "application_comments" c SET "organizationId" = a."organizationId" FROM "applications" a WHERE a."id" = c."applicationId";
ALTER TABLE "application_comments" ALTER COLUMN "organizationId" SET NOT NULL;

-- CreateIndex
CREATE INDEX "application_comments_organizationId_applicationId_idx" ON "application_comments"("organizationId", "applicationId");

-- CreateIndex
CREATE INDEX "pipeline_stages_organizationId_idx" ON "pipeline_stages"("organizationId");

-- AddForeignKey
ALTER TABLE "pipeline_stages" ADD CONSTRAINT "pipeline_stages_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_comments" ADD CONSTRAINT "application_comments_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
