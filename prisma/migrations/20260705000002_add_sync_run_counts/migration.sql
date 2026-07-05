-- AlterTable
ALTER TABLE "sync_runs" ADD COLUMN "processed_count" INTEGER;
ALTER TABLE "sync_runs" ADD COLUMN "failed_count" INTEGER;
