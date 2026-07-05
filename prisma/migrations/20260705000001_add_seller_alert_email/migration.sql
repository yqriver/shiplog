-- AlterTable
ALTER TABLE "sellers" ADD COLUMN "alert_email" TEXT;

-- DropIndex
DROP INDEX "alerts_dedupe_key_key";

-- CreateIndex
CREATE UNIQUE INDEX "alerts_seller_id_dedupe_key_key" ON "alerts"("seller_id", "dedupe_key");
