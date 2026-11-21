-- Jadwal absensi umum merupakan konfigurasi mingguan per sekolah. Relasi
-- komposit ke master menjamin jenis yang dipakai selalu milik tenant yang sama.
CREATE UNIQUE INDEX "JenisAbsensiUmum_sekolah_id_id_key"
ON "JenisAbsensiUmum"("sekolah_id", "id");

CREATE TABLE "JadwalAbsensiUmum" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "jenis_absensi_umum_id" INTEGER NOT NULL,
    "day_of_week" INTEGER NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "name_normalized" VARCHAR(100) NOT NULL,
    "start_time" VARCHAR(5) NOT NULL,
    "tolerance_minutes" INTEGER NOT NULL DEFAULT 0,
    "end_time" VARCHAR(5) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JadwalAbsensiUmum_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "JadwalAbsensiUmum_schedule_unique"
ON "JadwalAbsensiUmum"(
    "sekolah_id",
    "jenis_absensi_umum_id",
    "day_of_week",
    "name_normalized",
    "start_time",
    "end_time"
);

CREATE UNIQUE INDEX "JadwalAbsensiUmum_sekolah_id_id_key"
ON "JadwalAbsensiUmum"("sekolah_id", "id");

CREATE INDEX "JadwalAbsensiUmum_tenant_day_start_idx"
ON "JadwalAbsensiUmum"("sekolah_id", "day_of_week", "start_time");

ALTER TABLE "JadwalAbsensiUmum"
ADD CONSTRAINT "JadwalAbsensiUmum_sekolah_id_fkey"
FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "JadwalAbsensiUmum"
ADD CONSTRAINT "JadwalAbsensiUmum_sekolah_id_jenis_absensi_umum_id_fkey"
FOREIGN KEY ("sekolah_id", "jenis_absensi_umum_id")
REFERENCES "JenisAbsensiUmum"("sekolah_id", "id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "JadwalAbsensiUmum"
ADD CONSTRAINT "JadwalAbsensiUmum_day_of_week_check"
CHECK ("day_of_week" BETWEEN 1 AND 7);

ALTER TABLE "JadwalAbsensiUmum"
ADD CONSTRAINT "JadwalAbsensiUmum_start_time_check"
CHECK ("start_time" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');

ALTER TABLE "JadwalAbsensiUmum"
ADD CONSTRAINT "JadwalAbsensiUmum_end_time_check"
CHECK ("end_time" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');

ALTER TABLE "JadwalAbsensiUmum"
ADD CONSTRAINT "JadwalAbsensiUmum_tolerance_minutes_check"
CHECK ("tolerance_minutes" >= 0);

-- CASE melindungi cast dari nilai jam yang tidak valid. Constraint ini sekaligus
-- memastikan sesi selesai pada hari yang sama dan toleransi tidak melebihi durasi.
ALTER TABLE "JadwalAbsensiUmum"
ADD CONSTRAINT "JadwalAbsensiUmum_time_range_check"
CHECK (
    CASE
        WHEN
            "start_time" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
            AND "end_time" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
            AND "end_time" > "start_time"
        THEN
            "tolerance_minutes" <= (
                (
                    substring("end_time" FROM 1 FOR 2)::integer * 60
                    + substring("end_time" FROM 4 FOR 2)::integer
                )
                - (
                    substring("start_time" FROM 1 FOR 2)::integer * 60
                    + substring("start_time" FROM 4 FOR 2)::integer
                )
            )
        ELSE FALSE
    END
);

-- Metadata tab sudah ada dari seed. Query idempoten ini hanya memperbaiki
-- deskripsinya tanpa menjalankan seed penuh atau menggandakan menu.
UPDATE "Tab"
SET
    "desc" = 'Halaman pengelolaan jadwal kegiatan absensi umum mingguan sekolah.',
    "updated_at" = CURRENT_TIMESTAMP
WHERE "path" = 'jadwal_absensi_umum';

-- Rollback source-only:
-- Hapus tabel JadwalAbsensiUmum hanya setelah data diamankan atau tabel kosong.
-- Index JenisAbsensiUmum_sekolah_id_id_key baru boleh dihapus setelah FK komposit
-- JadwalAbsensiUmum dilepas.
