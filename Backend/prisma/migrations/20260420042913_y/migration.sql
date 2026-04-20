-- CreateEnum
CREATE TYPE "StatusLulus" AS ENUM ('lulus', 'tidak_lulus', 'pending');

-- CreateTable
CREATE TABLE "Ppdb" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "tahun_ajaran_id" INTEGER NOT NULL,
    "name" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT false,
    "description" TEXT,
    "start_date" DATE NOT NULL,
    "end_date" DATE NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Ppdb_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PendaftarPpdb" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "ppdb_id" INTEGER NOT NULL,
    "name" TEXT,
    "nisn" TEXT NOT NULL,
    "status_lulus" "StatusLulus" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PendaftarPpdb_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Ppdb" ADD CONSTRAINT "Ppdb_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Ppdb" ADD CONSTRAINT "Ppdb_tahun_ajaran_id_fkey" FOREIGN KEY ("tahun_ajaran_id") REFERENCES "TahunAjaran"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PendaftarPpdb" ADD CONSTRAINT "PendaftarPpdb_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PendaftarPpdb" ADD CONSTRAINT "PendaftarPpdb_ppdb_id_fkey" FOREIGN KEY ("ppdb_id") REFERENCES "Ppdb"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
