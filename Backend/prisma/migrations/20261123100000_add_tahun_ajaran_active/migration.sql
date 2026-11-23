-- Existing rows remain inactive. An operator must choose the default year
-- explicitly after the migration.
ALTER TABLE "TahunAjaran"
ADD COLUMN "active" BOOLEAN NOT NULL DEFAULT false;

CREATE UNIQUE INDEX "TahunAjaran_one_active_per_school"
ON "TahunAjaran" ("sekolah_id")
WHERE "active" = true;
