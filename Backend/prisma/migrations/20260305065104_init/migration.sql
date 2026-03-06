/*
  Warnings:

  - A unique constraint covering the columns `[uuid]` on the table `Sekolah` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[uuid]` on the table `StaffSekolah` will be added. If there are existing duplicate values, this will fail.
  - The required column `uuid` was added to the `Sekolah` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.
  - The required column `uuid` was added to the `StaffSekolah` table with a prisma-level default value. This is not possible if the table is not empty. Please add this column as optional, then populate it before making it required.

*/
-- AlterTable
ALTER TABLE "Sekolah" ADD COLUMN     "uuid" UUID NOT NULL;

-- AlterTable
ALTER TABLE "StaffSekolah" ADD COLUMN     "uuid" UUID NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Sekolah_uuid_key" ON "Sekolah"("uuid");

-- CreateIndex
CREATE UNIQUE INDEX "StaffSekolah_uuid_key" ON "StaffSekolah"("uuid");
