-- Migration: fix_sekolah_jwt_fields
-- Menyesuaikan tabel Sekolah dengan schema Prisma terkini:
-- - Menghapus kolom access_token dan refresh_token yang sudah tidak dipakai
-- - Menambahkan kolom jwt_secret_sekolah, jwt_secret_expires_sekolah,
--   jwt_refresh_secret_sekolah, jwt_refresh_secret_expires_sekolah

-- AlterTable
ALTER TABLE "Sekolah"
  DROP COLUMN IF EXISTS "access_token",
  DROP COLUMN IF EXISTS "refresh_token",
  ADD COLUMN IF NOT EXISTS "jwt_secret_sekolah" TEXT,
  ADD COLUMN IF NOT EXISTS "jwt_secret_expires_sekolah" TEXT,
  ADD COLUMN IF NOT EXISTS "jwt_refresh_secret_sekolah" TEXT,
  ADD COLUMN IF NOT EXISTS "jwt_refresh_secret_expires_sekolah" TEXT;
