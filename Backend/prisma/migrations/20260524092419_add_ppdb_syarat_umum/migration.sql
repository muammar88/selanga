-- CreateTable
CREATE TABLE "PpdbSyaratUmum" (
    "id" SERIAL NOT NULL,
    "ppdb_id" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PpdbSyaratUmum_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "PpdbSyaratUmum" ADD CONSTRAINT "PpdbSyaratUmum_ppdb_id_fkey" FOREIGN KEY ("ppdb_id") REFERENCES "Ppdb"("id") ON DELETE CASCADE ON UPDATE CASCADE;
