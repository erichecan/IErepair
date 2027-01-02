-- CreateEnum
CREATE TYPE "SeoKind" AS ENUM ('repair', 'product', 'store', 'model', 'content');

-- CreateEnum
CREATE TYPE "SeoState" AS ENUM ('draft', 'checked', 'sampled', 'live', 'held', 'noindex', 'retired');

-- CreateTable
CREATE TABLE "SeoPage" (
    "id" SERIAL NOT NULL,
    "kind" "SeoKind" NOT NULL,
    "sourceId" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "state" "SeoState" NOT NULL DEFAULT 'draft',
    "liveRevisionId" INTEGER,
    "candidateRevisionId" INTEGER,
    "publishedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SeoPage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeoRevision" (
    "id" SERIAL NOT NULL,
    "pageId" INTEGER NOT NULL,
    "version" INTEGER NOT NULL,
    "factsHash" TEXT NOT NULL,
    "templateVersion" TEXT NOT NULL,
    "promptVersion" TEXT NOT NULL,
    "blocksJson" JSONB NOT NULL,
    "faqJson" JSONB NOT NULL,
    "metricsJson" JSONB NOT NULL,
    "checksJson" JSONB NOT NULL,
    "reviewer" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SeoRevision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeoAlias" (
    "oldPath" TEXT NOT NULL,
    "pageId" INTEGER NOT NULL,
    "legacyMerchantId" INTEGER,
    "enabledAt" TIMESTAMP(3),

    CONSTRAINT "SeoAlias_pkey" PRIMARY KEY ("oldPath")
);

-- CreateTable
CREATE TABLE "CatalogFact" (
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "scope" TEXT NOT NULL DEFAULT 'global',
    "valueJson" JSONB NOT NULL,
    "unit" TEXT,
    "sourceRef" TEXT NOT NULL,
    "verifiedAt" TIMESTAMP(3) NOT NULL,
    "verifiedBy" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3),

    CONSTRAINT "CatalogFact_pkey" PRIMARY KEY ("entityType","entityId","key","scope")
);

-- CreateTable
CREATE TABLE "ProductCompatibility" (
    "productId" INTEGER NOT NULL,
    "deviceModelId" INTEGER NOT NULL,
    "sourceRef" TEXT NOT NULL,
    "verifiedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProductCompatibility_pkey" PRIMARY KEY ("productId","deviceModelId")
);

-- CreateTable
CREATE TABLE "SeoBatch" (
    "id" SERIAL NOT NULL,
    "kind" "SeoKind" NOT NULL,
    "state" "SeoState" NOT NULL DEFAULT 'draft',
    "sampleSeed" TEXT NOT NULL,
    "approvedBy" TEXT,
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SeoBatch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SeoBatchItem" (
    "batchId" INTEGER NOT NULL,
    "pageId" INTEGER NOT NULL,
    "previousRevisionId" INTEGER,
    "targetRevisionId" INTEGER NOT NULL,
    "previousState" "SeoState" NOT NULL,
    "targetPath" TEXT NOT NULL,
    "checksJson" JSONB NOT NULL,

    CONSTRAINT "SeoBatchItem_pkey" PRIMARY KEY ("batchId","pageId")
);

-- CreateTable
CREATE TABLE "SeoOutbox" (
    "eventKey" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "sourceVersion" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sentAt" TIMESTAMP(3),
    "lastError" TEXT,

    CONSTRAINT "SeoOutbox_pkey" PRIMARY KEY ("eventKey")
);

-- CreateIndex
CREATE UNIQUE INDEX "SeoPage_path_key" ON "SeoPage"("path");

-- CreateIndex
CREATE INDEX "SeoPage_state_kind_idx" ON "SeoPage"("state", "kind");

-- CreateIndex
CREATE UNIQUE INDEX "SeoPage_kind_sourceId_key" ON "SeoPage"("kind", "sourceId");

-- CreateIndex
CREATE UNIQUE INDEX "SeoRevision_pageId_version_key" ON "SeoRevision"("pageId", "version");

-- CreateIndex
CREATE INDEX "SeoAlias_pageId_idx" ON "SeoAlias"("pageId");

-- CreateIndex
CREATE INDEX "ProductCompatibility_deviceModelId_idx" ON "ProductCompatibility"("deviceModelId");

-- CreateIndex
CREATE INDEX "SeoBatchItem_pageId_idx" ON "SeoBatchItem"("pageId");

-- CreateIndex
CREATE INDEX "SeoOutbox_sentAt_nextAttemptAt_idx" ON "SeoOutbox"("sentAt", "nextAttemptAt");

-- AddForeignKey
ALTER TABLE "SeoRevision" ADD CONSTRAINT "SeoRevision_pageId_fkey" FOREIGN KEY ("pageId") REFERENCES "SeoPage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SeoAlias" ADD CONSTRAINT "SeoAlias_pageId_fkey" FOREIGN KEY ("pageId") REFERENCES "SeoPage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SeoBatchItem" ADD CONSTRAINT "SeoBatchItem_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "SeoBatch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SeoBatchItem" ADD CONSTRAINT "SeoBatchItem_pageId_fkey" FOREIGN KEY ("pageId") REFERENCES "SeoPage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
