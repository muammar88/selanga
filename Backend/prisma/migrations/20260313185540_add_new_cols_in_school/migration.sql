-- AlterTable
ALTER TABLE "Sekolah" ADD COLUMN     "subscription_end_at" TIMESTAMP(3),
ADD COLUMN     "subscription_start_at" TIMESTAMP(3),
ADD COLUMN     "theme_path" TEXT DEFAULT 'default';
