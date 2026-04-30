-- CreateTable
CREATE TABLE "Logs" (
    "id" SERIAL NOT NULL,
    "sekolah_id" INTEGER,
    "user_id" INTEGER,
    "action" TEXT NOT NULL,
    "module" TEXT,
    "description" TEXT,
    "ip_address" TEXT,
    "meta" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Logs_sekolah_id_idx" ON "Logs"("sekolah_id");

-- CreateIndex
CREATE INDEX "Logs_user_id_idx" ON "Logs"("user_id");

-- CreateIndex
CREATE INDEX "Logs_action_idx" ON "Logs"("action");

-- AddForeignKey
ALTER TABLE "Logs" ADD CONSTRAINT "Logs_sekolah_id_fkey" FOREIGN KEY ("sekolah_id") REFERENCES "Sekolah"("id") ON DELETE SET NULL ON UPDATE CASCADE;
