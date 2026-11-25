-- Fixture pre-Issue-055. Semua record masih berupa jadwal harian tanpa group_id.
INSERT INTO "Site" ("name", "url", "ssl", "type")
VALUES
    ('Issue 055 Site', 'https://issue055.test', 'none', 'sekolah');

INSERT INTO "Sekolah" (
    "site_id",
    "uuid",
    "name",
    "username",
    "password",
    "timezone"
)
SELECT
    "id",
    '00000000-0000-4000-8000-000000055001'::uuid,
    'Sekolah Issue 055 A',
    'issue055-school-a',
    'test-only',
    'Asia/Jakarta'
FROM "Site"
WHERE "name" = 'Issue 055 Site';

INSERT INTO "Sekolah" (
    "site_id",
    "uuid",
    "name",
    "username",
    "password",
    "timezone"
)
SELECT
    "id",
    '00000000-0000-4000-8000-000000055002'::uuid,
    'Sekolah Issue 055 B',
    'issue055-school-b',
    'test-only',
    'Asia/Jakarta'
FROM "Site"
WHERE "name" = 'Issue 055 Site';

INSERT INTO "JenisAbsensiUmum" (
    "sekolah_id",
    "name",
    "name_normalized",
    "description",
    "is_active"
)
SELECT
    "id",
    'Kehadiran Sekolah',
    'kehadiran sekolah',
    NULL,
    true
FROM "Sekolah"
WHERE "username" = 'issue055-school-a';

INSERT INTO "JenisAbsensiUmum" (
    "sekolah_id",
    "name",
    "name_normalized",
    "description",
    "is_active"
)
SELECT
    "id",
    'Kegiatan',
    'kegiatan',
    NULL,
    true
FROM "Sekolah"
WHERE "username" = 'issue055-school-a';

INSERT INTO "JenisAbsensiUmum" (
    "sekolah_id",
    "name",
    "name_normalized",
    "description",
    "is_active"
)
SELECT
    "id",
    'Kehadiran Sekolah',
    'kehadiran sekolah',
    NULL,
    true
FROM "Sekolah"
WHERE "username" = 'issue055-school-b';

WITH context AS (
    SELECT
        sekolah."id" AS sekolah_id,
        kehadiran."id" AS kehadiran_id,
        kegiatan."id" AS kegiatan_id
    FROM "Sekolah" AS sekolah
    INNER JOIN "JenisAbsensiUmum" AS kehadiran
        ON kehadiran."sekolah_id" = sekolah."id"
        AND kehadiran."name_normalized" = 'kehadiran sekolah'
    INNER JOIN "JenisAbsensiUmum" AS kegiatan
        ON kegiatan."sekolah_id" = sekolah."id"
        AND kegiatan."name_normalized" = 'kegiatan'
    WHERE sekolah."username" = 'issue055-school-a'
)
INSERT INTO "JadwalAbsensiUmum" (
    "sekolah_id",
    "jenis_absensi_umum_id",
    "day_of_week",
    "name",
    "name_normalized",
    "start_time",
    "tolerance_minutes",
    "end_time",
    "is_active"
)
SELECT
    context."sekolah_id",
    context."kehadiran_id",
    day,
    'Masuk Sekolah',
    'masuk sekolah',
    '07:00',
    10,
    '07:30',
    true
FROM context
CROSS JOIN generate_series(1, 4) AS day;

WITH context AS (
    SELECT
        sekolah."id" AS sekolah_id,
        kehadiran."id" AS kehadiran_id
    FROM "Sekolah" AS sekolah
    INNER JOIN "JenisAbsensiUmum" AS kehadiran
        ON kehadiran."sekolah_id" = sekolah."id"
        AND kehadiran."name_normalized" = 'kehadiran sekolah'
    WHERE sekolah."username" = 'issue055-school-a'
)
INSERT INTO "JadwalAbsensiUmum" (
    "sekolah_id",
    "jenis_absensi_umum_id",
    "day_of_week",
    "name",
    "name_normalized",
    "start_time",
    "tolerance_minutes",
    "end_time",
    "is_active"
)
SELECT
    context."sekolah_id",
    context."kehadiran_id",
    5,
    'Masuk Sekolah',
    'masuk sekolah',
    '07:00',
    5,
    '07:15',
    true
FROM context;

WITH context AS (
    SELECT
        sekolah."id" AS sekolah_id,
        kehadiran."id" AS kehadiran_id
    FROM "Sekolah" AS sekolah
    INNER JOIN "JenisAbsensiUmum" AS kehadiran
        ON kehadiran."sekolah_id" = sekolah."id"
        AND kehadiran."name_normalized" = 'kehadiran sekolah'
    WHERE sekolah."username" = 'issue055-school-a'
)
INSERT INTO "JadwalAbsensiUmum" (
    "sekolah_id",
    "jenis_absensi_umum_id",
    "day_of_week",
    "name",
    "name_normalized",
    "start_time",
    "tolerance_minutes",
    "end_time",
    "is_active"
)
SELECT
    context."sekolah_id",
    context."kehadiran_id",
    6,
    'MASUK SEKOLAH',
    'masuk sekolah',
    '08:00',
    0,
    '08:30',
    true
FROM context;

WITH context AS (
    SELECT
        sekolah."id" AS sekolah_id,
        kehadiran."id" AS kehadiran_id
    FROM "Sekolah" AS sekolah
    INNER JOIN "JenisAbsensiUmum" AS kehadiran
        ON kehadiran."sekolah_id" = sekolah."id"
        AND kehadiran."name_normalized" = 'kehadiran sekolah'
    WHERE sekolah."username" = 'issue055-school-a'
)
INSERT INTO "JadwalAbsensiUmum" (
    "sekolah_id",
    "jenis_absensi_umum_id",
    "day_of_week",
    "name",
    "name_normalized",
    "start_time",
    "tolerance_minutes",
    "end_time",
    "is_active"
)
SELECT
    context."sekolah_id",
    context."kehadiran_id",
    7,
    'Masuk Sekolah',
    'masuk sekolah',
    '07:00',
    10,
    '07:30',
    false
FROM context;

WITH context AS (
    SELECT
        sekolah."id" AS sekolah_id,
        kegiatan."id" AS kegiatan_id
    FROM "Sekolah" AS sekolah
    INNER JOIN "JenisAbsensiUmum" AS kegiatan
        ON kegiatan."sekolah_id" = sekolah."id"
        AND kegiatan."name_normalized" = 'kegiatan'
    WHERE sekolah."username" = 'issue055-school-a'
)
INSERT INTO "JadwalAbsensiUmum" (
    "sekolah_id",
    "jenis_absensi_umum_id",
    "day_of_week",
    "name",
    "name_normalized",
    "start_time",
    "tolerance_minutes",
    "end_time",
    "is_active"
)
SELECT
    context."sekolah_id",
    context."kegiatan_id",
    1,
    'Masuk Sekolah',
    'masuk sekolah',
    '07:00',
    10,
    '07:30',
    true
FROM context;

WITH context AS (
    SELECT
        sekolah."id" AS sekolah_id,
        kehadiran."id" AS kehadiran_id
    FROM "Sekolah" AS sekolah
    INNER JOIN "JenisAbsensiUmum" AS kehadiran
        ON kehadiran."sekolah_id" = sekolah."id"
        AND kehadiran."name_normalized" = 'kehadiran sekolah'
    WHERE sekolah."username" = 'issue055-school-b'
)
INSERT INTO "JadwalAbsensiUmum" (
    "sekolah_id",
    "jenis_absensi_umum_id",
    "day_of_week",
    "name",
    "name_normalized",
    "start_time",
    "tolerance_minutes",
    "end_time",
    "is_active"
)
SELECT
    context."sekolah_id",
    context."kehadiran_id",
    1,
    'Masuk Sekolah',
    'masuk sekolah',
    '07:00',
    10,
    '07:30',
    true
FROM context;

CREATE TABLE "_Issue055LegacySnapshot" AS
SELECT
    "id",
    "sekolah_id",
    "jenis_absensi_umum_id",
    "day_of_week",
    "name",
    "name_normalized",
    "start_time",
    "tolerance_minutes",
    "end_time",
    "is_active",
    "created_at",
    "updated_at"
FROM "JadwalAbsensiUmum";
