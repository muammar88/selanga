-- Identitas grup memisahkan satu jadwal logis dari record harian yang sudah ada.
-- Record harian tetap menjadi sumber pengaturan bersama dan constraint per hari
-- tidak diubah.
CREATE TABLE "JadwalAbsensiUmumGroup" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JadwalAbsensiUmumGroup_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "JadwalAbsensiUmumGroup_sekolah_id_id_key"
ON "JadwalAbsensiUmumGroup"("sekolah_id", "id");

ALTER TABLE "JadwalAbsensiUmum"
ADD COLUMN "group_id" INTEGER;

-- Kunci backfill memakai semua nilai yang wajib sama. Hari sengaja tidak ikut
-- karena beberapa record harian identik harus menjadi anggota grup yang sama.
CREATE TEMP TABLE "_JadwalAbsensiUmumGroupBackfill" ON COMMIT DROP AS
SELECT
    row_number() OVER (
        ORDER BY
            "sekolah_id",
            "jenis_absensi_umum_id",
            "name",
            "name_normalized",
            "start_time",
            "tolerance_minutes",
            "end_time",
            "is_active"
    )::text AS "backfill_key",
    grouped."sekolah_id",
    grouped."jenis_absensi_umum_id",
    grouped."name",
    grouped."name_normalized",
    grouped."start_time",
    grouped."tolerance_minutes",
    grouped."end_time",
    grouped."is_active",
    grouped."created_at",
    grouped."updated_at"
FROM (
    SELECT
        "sekolah_id",
        "jenis_absensi_umum_id",
        "name",
        "name_normalized",
        "start_time",
        "tolerance_minutes",
        "end_time",
        "is_active",
        MIN("created_at") AS "created_at",
        MAX("updated_at") AS "updated_at"
    FROM "JadwalAbsensiUmum"
    GROUP BY
        "sekolah_id",
        "jenis_absensi_umum_id",
        "name",
        "name_normalized",
        "start_time",
        "tolerance_minutes",
        "end_time",
        "is_active"
) AS grouped;

ALTER TABLE "JadwalAbsensiUmumGroup"
ADD COLUMN "_backfill_key" TEXT;

INSERT INTO "JadwalAbsensiUmumGroup" (
    "sekolah_id",
    "created_at",
    "updated_at",
    "_backfill_key"
)
SELECT
    "sekolah_id",
    "created_at",
    "updated_at",
    "backfill_key"
FROM "_JadwalAbsensiUmumGroupBackfill"
ORDER BY "backfill_key"::integer;

UPDATE "JadwalAbsensiUmum" AS schedule
SET "group_id" = schedule_group."id"
FROM "_JadwalAbsensiUmumGroupBackfill" AS mapping
INNER JOIN "JadwalAbsensiUmumGroup" AS schedule_group
    ON schedule_group."sekolah_id" = mapping."sekolah_id"
    AND schedule_group."_backfill_key" = mapping."backfill_key"
WHERE
    schedule."sekolah_id" = mapping."sekolah_id"
    AND schedule."jenis_absensi_umum_id" = mapping."jenis_absensi_umum_id"
    AND schedule."name" = mapping."name"
    AND schedule."name_normalized" = mapping."name_normalized"
    AND schedule."start_time" = mapping."start_time"
    AND schedule."tolerance_minutes" = mapping."tolerance_minutes"
    AND schedule."end_time" = mapping."end_time"
    AND schedule."is_active" = mapping."is_active";

ALTER TABLE "JadwalAbsensiUmumGroup"
DROP COLUMN "_backfill_key";

-- Hentikan migrasi sebelum constraint dipasang jika ada record yang tidak
-- terpetakan atau satu grup memiliki pengaturan campuran.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM "JadwalAbsensiUmum"
        WHERE "group_id" IS NULL
    ) THEN
        RAISE EXCEPTION 'Backfill jadwal absensi umum menyisakan record tanpa grup';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM "JadwalAbsensiUmumGroup" AS schedule_group
        LEFT JOIN "JadwalAbsensiUmum" AS schedule
            ON schedule."group_id" = schedule_group."id"
            AND schedule."sekolah_id" = schedule_group."sekolah_id"
        WHERE schedule."id" IS NULL
    ) THEN
        RAISE EXCEPTION 'Backfill jadwal absensi umum menghasilkan grup kosong';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM "JadwalAbsensiUmum"
        GROUP BY "group_id"
        HAVING COUNT(
            DISTINCT ROW(
                "sekolah_id",
                "jenis_absensi_umum_id",
                "name",
                "name_normalized",
                "start_time",
                "tolerance_minutes",
                "end_time",
                "is_active"
            )
        ) > 1
    ) THEN
        RAISE EXCEPTION 'Backfill jadwal absensi umum menghasilkan pengaturan grup campuran';
    END IF;
END $$;

ALTER TABLE "JadwalAbsensiUmum"
ALTER COLUMN "group_id" SET NOT NULL;

CREATE UNIQUE INDEX "JadwalAbsensiUmum_group_day_unique"
ON "JadwalAbsensiUmum"("group_id", "day_of_week");

CREATE INDEX "JadwalAbsensiUmum_tenant_group_idx"
ON "JadwalAbsensiUmum"("sekolah_id", "group_id");

ALTER TABLE "JadwalAbsensiUmumGroup"
ADD CONSTRAINT "JadwalAbsensiUmumGroup_sekolah_id_fkey"
FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "JadwalAbsensiUmum"
ADD CONSTRAINT "JadwalAbsensiUmum_sekolah_id_group_id_fkey"
FOREIGN KEY ("sekolah_id", "group_id")
REFERENCES "JadwalAbsensiUmumGroup"("sekolah_id", "id")
ON DELETE RESTRICT ON UPDATE CASCADE;

-- Rollback source-only:
-- Pertahankan grup dan record harian setelah fitur dipakai. Grup tidak boleh
-- dilepas tanpa memastikan penulis/API lama dipulihkan dan semua data diamankan.
