-- Identitas tahun ajaran ditambahkan tanpa mengubah ID atau baris jadwal lama.
-- NULL berarti jadwal legacy yang harus ditetapkan admin secara eksplisit.
ALTER TABLE "SubjectSchedule"
ADD COLUMN "tahun_ajaran_id" INTEGER;

-- Tahun ajaran yang sudah dipakai jadwal tidak boleh ikut terhapus.
ALTER TABLE "SubjectSchedule"
ADD CONSTRAINT "SubjectSchedule_tahun_ajaran_id_fkey"
FOREIGN KEY ("tahun_ajaran_id") REFERENCES "TahunAjaran"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX "SubjectSchedule_sekolah_id_tahun_ajaran_id_kelas_id_day_start_time_idx"
ON "SubjectSchedule"("sekolah_id", "tahun_ajaran_id", "kelas_id", "day", "start_time");

CREATE INDEX "SubjectSchedule_sekolah_id_kelas_id_tahun_ajaran_id_idx"
ON "SubjectSchedule"("sekolah_id", "kelas_id", "tahun_ajaran_id");

-- Penerapan nyata:
-- 1. Backup database dan pastikan jumlah jadwal/absensi sebelum migrasi.
-- 2. Jalankan migrasi ini tanpa mengisi tahun pada data lama.
-- 3. Tetapkan tahun melalui UI setelah audit tanggal absensi.
--
-- Rollback source saja tidak mengembalikan skema. Rollback database yang
-- menghapus kolom/FK/indeks bersifat destruktif dan tidak boleh otomatis:
-- data penetapan tahun akan hilang, sementara baris jadwal dan absensi lama
-- tetap dipertahankan bila kolom nullable tersebut dilepas.
