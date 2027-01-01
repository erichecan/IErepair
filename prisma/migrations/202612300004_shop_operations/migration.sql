ALTER TABLE "RepairBooking" ADD COLUMN "technician" TEXT, ADD COLUMN "workshopStage" TEXT NOT NULL DEFAULT 'received';
ALTER TABLE "TradeAssessment" ADD COLUMN "linkedOrder" TEXT UNIQUE;
ALTER TABLE "ShopOrder" ADD COLUMN "creditCents" INT NOT NULL DEFAULT 0;
CREATE TABLE "ClubDeposit" ("id" SERIAL PRIMARY KEY,"merchantId" INT NOT NULL REFERENCES "Merchant"("id"),"customer" TEXT NOT NULL,"sku" TEXT NOT NULL,"priceCents" INT NOT NULL,"depositCents" INT NOT NULL,"deadline" TIMESTAMP(3) NOT NULL,"closed" BOOLEAN NOT NULL DEFAULT false,"createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE INDEX "ClubDeposit_merchantId_closed_idx" ON "ClubDeposit"("merchantId","closed");
