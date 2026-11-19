WITH
  site_row AS (
    INSERT INTO "Site" ("name", "type")
    VALUES ('Issue 015 Legacy Site', 'sekolah')
    RETURNING "id"
  ),
  sekolah_row AS (
    INSERT INTO "Sekolah" (
      "site_id",
      "uuid",
      "name",
      "username",
      "password"
    )
    SELECT
      "id",
      '00000000-0000-4000-8000-000000000015'::uuid,
      'Issue 015 Legacy School',
      'issue015-legacy-pre-migration',
      'test-only'
    FROM site_row
    RETURNING "id"
  ),
  jabatan_row AS (
    INSERT INTO "JabatanSekolah" ("sekolah_id", "name")
    SELECT "id", 'Guru'
    FROM sekolah_row
    RETURNING "id", "sekolah_id"
  ),
  pegawai_row AS (
    INSERT INTO "Pegawai" (
      "sekolah_id",
      "uuid",
      "name",
      "jabatan_id",
      "gender",
      "status_pegawai",
      "status_aktif",
      "username",
      "password"
    )
    SELECT
      "sekolah_id",
      '00000000-0000-4000-8000-000000000016'::uuid,
      'Pegawai Legacy',
      "id",
      'laki_laki',
      'pns',
      'aktif',
      'issue015-legacy-employee',
      'test-only'
    FROM jabatan_row
    RETURNING "id", "sekolah_id"
  )
INSERT INTO "Presensi" (
  "sekolah_id",
  "pegawai_id",
  "check_in_time",
  "check_out_time",
  "presensi_date"
)
SELECT
  "sekolah_id",
  "id",
  '2026-11-18 01:05:00'::timestamp,
  '2026-11-18 09:00:00'::timestamp,
  '2026-11-18'::date
FROM pegawai_row;
