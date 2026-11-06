-- CreateIndex
CREATE INDEX "PendaftarPpdb_sekolah_id_idx" ON "PendaftarPpdb"("sekolah_id");

-- CreateIndex
CREATE INDEX "PendaftarPpdb_ppdb_id_idx" ON "PendaftarPpdb"("ppdb_id");

-- CreateIndex
CREATE INDEX "PendaftarPpdb_ppdb_jalur_id_idx" ON "PendaftarPpdb"("ppdb_jalur_id");

-- CreateIndex
CREATE INDEX "Ppdb_sekolah_id_idx" ON "Ppdb"("sekolah_id");

-- CreateIndex
CREATE INDEX "Ppdb_tahun_ajaran_id_idx" ON "Ppdb"("tahun_ajaran_id");

-- CreateIndex
CREATE INDEX "PpdbAlur_ppdb_id_idx" ON "PpdbAlur"("ppdb_id");

-- CreateIndex
CREATE INDEX "PpdbFaq_sekolah_id_idx" ON "PpdbFaq"("sekolah_id");

-- CreateIndex
CREATE INDEX "PpdbJadwal_jalur_id_idx" ON "PpdbJadwal"("jalur_id");

-- CreateIndex
CREATE INDEX "PpdbJadwal_ppdb_id_idx" ON "PpdbJadwal"("ppdb_id");

-- CreateIndex
CREATE INDEX "PpdbJalur_ppdb_id_idx" ON "PpdbJalur"("ppdb_id");

-- CreateIndex
CREATE INDEX "PpdbSyarat_jalur_id_idx" ON "PpdbSyarat"("jalur_id");

-- CreateIndex
CREATE INDEX "PpdbSyarat_ppdb_id_idx" ON "PpdbSyarat"("ppdb_id");

-- CreateIndex
CREATE INDEX "PpdbSyaratUmum_ppdb_id_idx" ON "PpdbSyaratUmum"("ppdb_id");

-- CreateIndex
CREATE INDEX "Siswa_tahun_ajaran_id_idx" ON "Siswa"("tahun_ajaran_id");

-- CreateIndex
CREATE INDEX "Siswa_spp_id_idx" ON "Siswa"("spp_id");

-- CreateIndex
CREATE INDEX "Spp_sekolah_id_idx" ON "Spp"("sekolah_id");

-- CreateIndex
CREATE INDEX "TahunAjaran_sekolah_id_idx" ON "TahunAjaran"("sekolah_id");
