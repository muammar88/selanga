-- Master jenis absensi umum dimiliki oleh satu sekolah. Foreign key Restrict
-- mencegah penghapusan sekolah yang masih memiliki master jenis absensi.
CREATE TABLE "JenisAbsensiUmum" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "name_normalized" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JenisAbsensiUmum_pkey" PRIMARY KEY ("id")
);

-- Constraint ini adalah perlindungan utama dari duplikasi nama ekuivalen,
-- termasuk dua request create yang berjalan bersamaan.
CREATE UNIQUE INDEX "JenisAbsensiUmum_sekolah_id_name_normalized_key"
ON "JenisAbsensiUmum"("sekolah_id", "name_normalized");

ALTER TABLE "JenisAbsensiUmum"
ADD CONSTRAINT "JenisAbsensiUmum_sekolah_id_fkey"
FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

-- Perbarui hanya metadata tab yang sudah ada. Query ini idempoten dan tidak
-- menjalankan seed penuh atau menyentuh data bisnis lain.
UPDATE "Tab"
SET
    "desc" = 'Halaman pengelolaan kategori kegiatan absensi umum sekolah.',
    "updated_at" = CURRENT_TIMESTAMP
WHERE "path" = 'jenis_absensi_umum';

-- Rollback source-only (hanya jika belum ada data yang harus dipertahankan):
-- DROP TABLE "JenisAbsensiUmum";
-- Integrasi jadwal berikutnya wajib memakai foreign key
-- jenis_absensi_umum_id -> JenisAbsensiUmum.id ON DELETE RESTRICT.
