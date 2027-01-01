ALTER TABLE "Product" ADD COLUMN "sku" TEXT UNIQUE;
ALTER TABLE "MerchantProduct" ADD COLUMN "available" INTEGER NOT NULL DEFAULT 0 CHECK ("available" >= 0);
CREATE TABLE "ShopOrder" (
 "reference" TEXT PRIMARY KEY,
 "merchantId" INTEGER NOT NULL REFERENCES "Merchant"("id"),
 "customer" TEXT NOT NULL, "email" TEXT NOT NULL,
 "lines" JSONB NOT NULL, "totalCents" INTEGER NOT NULL,
 "status" TEXT NOT NULL DEFAULT 'requested',
 "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX "ShopOrder_merchantId_createdAt_idx" ON "ShopOrder"("merchantId","createdAt");
