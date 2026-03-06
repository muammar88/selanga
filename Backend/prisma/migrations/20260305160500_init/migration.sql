-- CreateEnum
CREATE TYPE "PermitType" AS ENUM ('dinas_luar', 'izin', 'cuti_hamil', 'sakit');

-- CreateTable
CREATE TABLE "Permit" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "staff_sekolah_id" INTEGER NOT NULL,
    "start_permit_date" DATE NOT NULL,
    "end_permit_date" DATE NOT NULL,
    "type" "PermitType" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Permit_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "Permit" ADD CONSTRAINT "Permit_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Permit" ADD CONSTRAINT "Permit_staff_sekolah_id_fkey" FOREIGN KEY ("staff_sekolah_id") REFERENCES "StaffSekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
