-- CreateTable
CREATE TABLE "PpdbJalur" (
    "id" SERIAL NOT NULL,
    "ppdb_id" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "tag" TEXT,
    "tag_type" TEXT,
    "icon" TEXT,
    "description" TEXT,
    "kuota" INTEGER,
    "persen" TEXT,
    "featured" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PpdbJalur_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PpdbSyarat" (
    "id" SERIAL NOT NULL,
    "jalur_id" INTEGER,
    "ppdb_id" INTEGER,
    "description" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PpdbSyarat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PpdbAlur" (
    "id" SERIAL NOT NULL,
    "ppdb_id" INTEGER NOT NULL,
    "num" INTEGER NOT NULL,
    "icon" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PpdbAlur_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PpdbJadwal" (
    "id" SERIAL NOT NULL,
    "jalur_id" INTEGER,
    "ppdb_id" INTEGER NOT NULL,
    "kegiatan" TEXT NOT NULL,
    "tgl" TEXT NOT NULL,
    "type" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PpdbJadwal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PpdbFaq" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "is_open" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PpdbFaq_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "PpdbJalur" ADD CONSTRAINT "PpdbJalur_ppdb_id_fkey" FOREIGN KEY ("ppdb_id") REFERENCES "Ppdb"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PpdbSyarat" ADD CONSTRAINT "PpdbSyarat_jalur_id_fkey" FOREIGN KEY ("jalur_id") REFERENCES "PpdbJalur"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PpdbSyarat" ADD CONSTRAINT "PpdbSyarat_ppdb_id_fkey" FOREIGN KEY ("ppdb_id") REFERENCES "Ppdb"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PpdbAlur" ADD CONSTRAINT "PpdbAlur_ppdb_id_fkey" FOREIGN KEY ("ppdb_id") REFERENCES "Ppdb"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PpdbJadwal" ADD CONSTRAINT "PpdbJadwal_jalur_id_fkey" FOREIGN KEY ("jalur_id") REFERENCES "PpdbJalur"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PpdbJadwal" ADD CONSTRAINT "PpdbJadwal_ppdb_id_fkey" FOREIGN KEY ("ppdb_id") REFERENCES "Ppdb"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PpdbFaq" ADD CONSTRAINT "PpdbFaq_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE CASCADE ON UPDATE CASCADE;
