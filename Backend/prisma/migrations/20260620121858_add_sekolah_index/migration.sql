-- CreateIndex
CREATE INDEX "GroupSekolah_sekolah_id_idx" ON "GroupSekolah"("sekolah_id");

-- CreateIndex
CREATE INDEX "JabatanSekolah_sekolah_id_idx" ON "JabatanSekolah"("sekolah_id");

-- CreateIndex
CREATE INDEX "Kelas_sekolah_id_idx" ON "Kelas"("sekolah_id");

-- CreateIndex
CREATE INDEX "Parent_sekolah_id_idx" ON "Parent"("sekolah_id");

-- CreateIndex
CREATE INDEX "Pegawai_sekolah_id_idx" ON "Pegawai"("sekolah_id");

-- CreateIndex
CREATE INDEX "Room_sekolah_id_idx" ON "Room"("sekolah_id");

-- CreateIndex
CREATE INDEX "Siswa_sekolah_id_idx" ON "Siswa"("sekolah_id");

-- CreateIndex
CREATE INDEX "Subject_sekolah_id_idx" ON "Subject"("sekolah_id");

-- CreateIndex
CREATE INDEX "UserSekolah_sekolah_id_idx" ON "UserSekolah"("sekolah_id");

-- CreateIndex
CREATE INDEX "WorkTime_sekolah_id_idx" ON "WorkTime"("sekolah_id");
