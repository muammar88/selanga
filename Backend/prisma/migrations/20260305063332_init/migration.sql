/*
  Warnings:

  - A unique constraint covering the columns `[staff_sekolah_id,presensi_date]` on the table `Presensi` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Presensi" ALTER COLUMN "check_in_time" DROP NOT NULL,
ALTER COLUMN "check_in_latitude" DROP NOT NULL,
ALTER COLUMN "check_in_longitude" DROP NOT NULL,
ALTER COLUMN "check_out_time" DROP NOT NULL,
ALTER COLUMN "check_out_latitude" DROP NOT NULL,
ALTER COLUMN "check_out_longitude" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "Presensi_sekolah_id_idx" ON "Presensi"("sekolah_id");

-- CreateIndex
CREATE UNIQUE INDEX "Presensi_staff_sekolah_id_presensi_date_key" ON "Presensi"("staff_sekolah_id", "presensi_date");
