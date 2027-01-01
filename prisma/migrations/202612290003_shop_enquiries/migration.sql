CREATE TABLE "ShopEnquiry" ("id" SERIAL PRIMARY KEY,"merchantId" INT NOT NULL REFERENCES "Merchant"("id"),"topic" TEXT NOT NULL,"email" TEXT NOT NULL,"message" TEXT NOT NULL,"closed" BOOLEAN NOT NULL DEFAULT false,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX "ShopEnquiry_merchantId_closed_idx" ON "ShopEnquiry"("merchantId","closed");
