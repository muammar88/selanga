-- AlterTable
ALTER TABLE "PendaftarPpdb" ADD COLUMN "nisn" TEXT,
ADD COLUMN "email" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "PendaftarPpdb_sekolah_id_ppdb_id_nisn_key" ON "PendaftarPpdb"("sekolah_id", "ppdb_id", "nisn");

-- CreateIndex
CREATE UNIQUE INDEX "PendaftarPpdb_sekolah_id_ppdb_id_email_key" ON "PendaftarPpdb"("sekolah_id", "ppdb_id", "email");
