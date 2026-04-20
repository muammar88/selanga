/*
  Warnings:

  - You are about to drop the column `nisn` on the `PendaftarPpdb` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "PendaftarPpdb" DROP COLUMN "nisn",
ADD COLUMN     "nem" TEXT;
