-- Issue 081: bind employee positions to the employee's own school.
BEGIN;
CREATE UNIQUE INDEX "JabatanSekolah_sekolah_id_id_key"
ON "JabatanSekolah"("sekolah_id", "id");

-- Never guess a replacement position. Migrate only after operator-approved
-- remediation has made every employee-position relation tenant-consistent.
DO $$
DECLARE
  mismatch_count BIGINT;
BEGIN
  SELECT COUNT(*)
  INTO mismatch_count
  FROM "Pegawai" p
  JOIN "JabatanSekolah" j ON j."id" = p."jabatan_id"
  WHERE p."sekolah_id" <> j."sekolah_id";

  IF mismatch_count > 0 THEN
    RAISE EXCEPTION
      'ISSUE081_CROSS_TENANT_JABATAN_REFERENCE: % relation(s) must be remediated before this migration.',
      mismatch_count
      USING HINT = 'Run the Issue 081 remediation tool in dry-run mode, obtain approval for an explicit mapping, apply it while the deletion job is locked, then retry migration.';
  END IF;
END
$$;

-- Validate the replacement before removing the old FK. Explicit transaction
-- boundaries make failure/retry atomic independently of the migration caller.
ALTER TABLE "Pegawai"
ADD CONSTRAINT "Pegawai_sekolah_id_jabatan_id_fkey"
FOREIGN KEY ("sekolah_id", "jabatan_id")
REFERENCES "JabatanSekolah"("sekolah_id", "id")
ON DELETE RESTRICT
ON UPDATE RESTRICT
NOT VALID;

ALTER TABLE "Pegawai" VALIDATE CONSTRAINT "Pegawai_sekolah_id_jabatan_id_fkey";
ALTER TABLE "Pegawai" DROP CONSTRAINT "Pegawai_jabatan_id_fkey";
COMMIT;
