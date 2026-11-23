-- QR siswa memakai token acak yang terpisah dari NIS dan identitas login.
ALTER TABLE "Siswa"
ADD COLUMN "qr_token" UUID;

CREATE UNIQUE INDEX "Siswa_qr_token_key"
ON "Siswa"("qr_token");

CREATE UNIQUE INDEX "Siswa_sekolah_id_id_key"
ON "Siswa"("sekolah_id", "id");

CREATE UNIQUE INDEX "TahunAjaran_sekolah_id_id_key"
ON "TahunAjaran"("sekolah_id", "id");

CREATE UNIQUE INDEX "Pegawai_sekolah_id_id_key"
ON "Pegawai"("sekolah_id", "id");

-- Presensi pelajaran lama tetap berada di tabel yang sama. Kolom baru nullable
-- agar data historis tidak diubah menjadi seolah-olah berasal dari scan.
ALTER TABLE "PresensiSiswa"
ADD COLUMN "scanned_at" TIMESTAMP(3),
ADD COLUMN "recorded_by_pegawai_id" INTEGER;

CREATE INDEX "PresensiSiswa_recorded_by_pegawai_id_idx"
ON "PresensiSiswa"("recorded_by_pegawai_id");

ALTER TABLE "PresensiSiswa"
ADD CONSTRAINT "PresensiSiswa_recorded_by_pegawai_id_fkey"
FOREIGN KEY ("recorded_by_pegawai_id")
REFERENCES "Pegawai"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;

-- Presensi umum tidak dipaksakan masuk ke jadwal pelajaran. Foreign key
-- komposit menjaga siswa, tahun ajaran, jenis, dan pencatat tetap satu tenant.
CREATE TABLE "PresensiSiswaUmum" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "siswa_id" INTEGER NOT NULL,
    "tahun_ajaran_id" INTEGER NOT NULL,
    "jenis_absensi_umum_id" INTEGER NOT NULL,
    "status" "StatusPresensiSiswa" NOT NULL DEFAULT 'HADIR',
    "presensi_date" DATE NOT NULL,
    "scanned_at" TIMESTAMP(3) NOT NULL,
    "recorded_by_pegawai_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PresensiSiswaUmum_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PresensiSiswaUmum_scan_identity"
ON "PresensiSiswaUmum"(
    "sekolah_id",
    "tahun_ajaran_id",
    "jenis_absensi_umum_id",
    "presensi_date",
    "siswa_id"
);

CREATE INDEX "PresensiSiswaUmum_sekolah_id_presensi_date_jenis_absen_idx"
ON "PresensiSiswaUmum"("sekolah_id", "presensi_date", "jenis_absensi_umum_id");

CREATE INDEX "PresensiSiswaUmum_sekolah_id_siswa_id_presensi_date_idx"
ON "PresensiSiswaUmum"("sekolah_id", "siswa_id", "presensi_date");

ALTER TABLE "PresensiSiswaUmum"
ADD CONSTRAINT "PresensiSiswaUmum_sekolah_id_fkey"
FOREIGN KEY ("sekolah_id")
REFERENCES "Sekolah"("id")
ON DELETE RESTRICT
ON UPDATE CASCADE;

ALTER TABLE "PresensiSiswaUmum"
ADD CONSTRAINT "PresensiSiswaUmum_sekolah_id_siswa_id_fkey"
FOREIGN KEY ("sekolah_id", "siswa_id")
REFERENCES "Siswa"("sekolah_id", "id")
ON DELETE RESTRICT
ON UPDATE CASCADE;

ALTER TABLE "PresensiSiswaUmum"
ADD CONSTRAINT "PresensiSiswaUmum_sekolah_id_tahun_ajaran_id_fkey"
FOREIGN KEY ("sekolah_id", "tahun_ajaran_id")
REFERENCES "TahunAjaran"("sekolah_id", "id")
ON DELETE RESTRICT
ON UPDATE CASCADE;

ALTER TABLE "PresensiSiswaUmum"
ADD CONSTRAINT "PresensiSiswaUmum_sekolah_id_jenis_absensi_umum_id_fkey"
FOREIGN KEY ("sekolah_id", "jenis_absensi_umum_id")
REFERENCES "JenisAbsensiUmum"("sekolah_id", "id")
ON DELETE RESTRICT
ON UPDATE CASCADE;

ALTER TABLE "PresensiSiswaUmum"
ADD CONSTRAINT "PresensiSiswaUmum_sekolah_id_recorded_by_pegawai_id_fkey"
FOREIGN KEY ("sekolah_id", "recorded_by_pegawai_id")
REFERENCES "Pegawai"("sekolah_id", "id")
ON DELETE RESTRICT
ON UPDATE CASCADE;
