-- AlterTable
ALTER TABLE "PendaftarPpdb" ADD COLUMN     "ppdb_jalur_id" INTEGER;

-- AddForeignKey
ALTER TABLE "PendaftarPpdb" ADD CONSTRAINT "PendaftarPpdb_ppdb_jalur_id_fkey" FOREIGN KEY ("ppdb_jalur_id") REFERENCES "PpdbJalur"("id") ON DELETE SET NULL ON UPDATE CASCADE;
