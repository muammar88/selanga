-- CreateTable
CREATE TABLE "Sekolah" (
    "id" SERIAL NOT NULL,
    "name" TEXT,
    "logo" TEXT,
    "alamat" TEXT,

    CONSTRAINT "Sekolah_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JabatanSekolah" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "name" TEXT,

    CONSTRAINT "JabatanSekolah_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StaffSekolah" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "name" TEXT,
    "jabatan_id" INTEGER NOT NULL,

    CONSTRAINT "StaffSekolah_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "JabatanSekolah" ADD CONSTRAINT "JabatanSekolah_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffSekolah" ADD CONSTRAINT "StaffSekolah_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StaffSekolah" ADD CONSTRAINT "StaffSekolah_jabatan_id_fkey" FOREIGN KEY ("jabatan_id") REFERENCES "JabatanSekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
