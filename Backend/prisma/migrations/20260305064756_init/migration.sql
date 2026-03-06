-- CreateTable
CREATE TABLE "WorkDay" (
    "id" SERIAL NOT NULL,
    "name" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkDay_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkTime" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "work_day_id" INTEGER NOT NULL,
    "start_check_in" TEXT,
    "end_check_in" TEXT,
    "start_check_out" TEXT,
    "end_check_out" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkTime_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "WorkTime" ADD CONSTRAINT "WorkTime_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkTime" ADD CONSTRAINT "WorkTime_work_day_id_fkey" FOREIGN KEY ("work_day_id") REFERENCES "WorkDay"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
