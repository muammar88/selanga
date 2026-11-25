-- CreateTable
CREATE TABLE "PengaturanKartuSiswa" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "layout_config" JSONB NOT NULL,
    "konten_belakang" TEXT NOT NULL DEFAULT '',
    "teks_penerbitan" TEXT,
    "nama_kepala_sekolah" TEXT,
    "jabatan_kepala_sekolah" TEXT,
    "background_depan" TEXT,
    "background_belakang" TEXT,
    "tanda_tangan" TEXT,
    "stempel" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PengaturanKartuSiswa_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PengaturanKartuSiswa_sekolah_id_key" ON "PengaturanKartuSiswa"("sekolah_id");

-- AddForeignKey
ALTER TABLE "PengaturanKartuSiswa"
ADD CONSTRAINT "PengaturanKartuSiswa_sekolah_id_fkey"
FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id")
ON DELETE CASCADE ON UPDATE CASCADE;
