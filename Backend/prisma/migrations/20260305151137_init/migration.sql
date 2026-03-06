-- CreateTable
CREATE TABLE "AnnualHolliday" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "day" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "desc" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnnualHolliday_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OneTimeHolliday" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER NOT NULL,
    "holiday" DATE NOT NULL,
    "desc" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OneTimeHolliday_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "AnnualHolliday" ADD CONSTRAINT "AnnualHolliday_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OneTimeHolliday" ADD CONSTRAINT "OneTimeHolliday_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
