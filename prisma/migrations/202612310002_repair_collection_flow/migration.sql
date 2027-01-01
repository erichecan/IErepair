ALTER TABLE "RepairBooking"
  DROP CONSTRAINT "RepairBooking_merchantId_fkey";

ALTER TABLE "RepairBooking"
  ALTER COLUMN "merchantId" DROP NOT NULL,
  ADD COLUMN "serviceMode" TEXT NOT NULL DEFAULT 'in_store',
  ADD COLUMN "collectionAddress" TEXT,
  ADD COLUMN "termsAccepted" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "RepairBooking"
  ADD CONSTRAINT "RepairBooking_merchantId_fkey"
  FOREIGN KEY ("merchantId") REFERENCES "Merchant"("id") ON DELETE SET NULL ON UPDATE CASCADE;
