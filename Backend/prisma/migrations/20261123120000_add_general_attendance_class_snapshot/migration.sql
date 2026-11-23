-- Snapshot kelas umum hanya diisi oleh scan baru. Record lama tetap
-- tidak diketahui dan tidak diisi ulang dari kelas siswa saat ini.
ALTER TABLE "PresensiSiswaUmum"
ADD COLUMN "class_name_at_scan" TEXT,
ADD COLUMN "class_snapshot_available" BOOLEAN NOT NULL DEFAULT false;
