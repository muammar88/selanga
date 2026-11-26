import { defineAsyncComponent } from 'vue';

export const tabComponents: Record<string, any> = {
  dashboard: defineAsyncComponent(() => import('@modules/Sekolah/Dashboard/Dashboard.vue')),
  daftar_mata_pelajaran: defineAsyncComponent(
    () => import('@modules/Sekolah/MataPelajaran/MataPelajaran.vue'),
  ),
  daftar_pegawai: defineAsyncComponent(
    () => import('@modules/Sekolah/DaftarPegawai/DaftarPegawai.vue'),
  ),
  daftar_siswa: defineAsyncComponent(() => import('@modules/Sekolah/DaftarSiswa/DaftarSiswa.vue')),
  pengaturan_kartu_siswa: defineAsyncComponent(
    () => import('@modules/Sekolah/DaftarSiswa/components/PengaturanKartuSiswa.vue'),
  ),
  cetak_kartu_siswa: defineAsyncComponent(
    () => import('@modules/Sekolah/DaftarSiswa/components/CetakKartuSiswa.vue'),
  ),
  daftar_jurusan: defineAsyncComponent(
    () => import('@modules/Sekolah/DaftarJurusan/DaftarJurusan.vue'),
  ),
  daftar_ruangan: defineAsyncComponent(
    () => import('@modules/Sekolah/DaftarRuangan/DaftarRuangan.vue'),
  ),
  daftar_kelas: defineAsyncComponent(() => import('@modules/Sekolah/DaftarKelas/DaftarKelas.vue')),
  riwayat_izin_pegawai: defineAsyncComponent(
    () => import('@modules/Sekolah/RiwayatIzinPegawai/RiwayatIzinPegawai.vue'),
  ),
  riwayat_absensi_pegawai: defineAsyncComponent(
    () => import('@modules/Sekolah/RiwayatAbsensiPegawai/RiwayatAbsensiPegawai.vue'),
  ),
  jadwal_mata_pelajaran: defineAsyncComponent(
    () => import('@modules/Sekolah/JadwalMataPelajaran/JadwalMataPelajaran.vue'),
  ),
  waktu_kerja: defineAsyncComponent(() => import('@modules/Sekolah/WaktuKerja/WaktuKerja.vue')),
  daftar_hari_libur: defineAsyncComponent(
    () => import('@modules/Sekolah/DaftarHariLibur/DaftarHariLibur.vue'),
  ),
  daftar_hari_libur_tahunan: defineAsyncComponent(
    () => import('@modules/Sekolah/DaftarHariLiburTahunan/DaftarHariLiburTahunan.vue'),
  ),
  ringkasan: defineAsyncComponent(() => import('@modules/Sekolah/Ringkasan/Ringkasan.vue')),
  daftar_grup: defineAsyncComponent(() => import('@modules/Sekolah/Grup/Grup.vue')),
  biaya_spp: defineAsyncComponent(() => import('@modules/Sekolah/BiayaSpp/BiayaSpp.vue')),
  daftar_pengguna: defineAsyncComponent(() => import('@modules/Sekolah/Pengguna/Pengguna.vue')),
  orang_tua_wali: defineAsyncComponent(
    () => import('@modules/Sekolah/OrangTuaWali/OrangTuaWali.vue'),
  ),
  ppdb: defineAsyncComponent(() => import('@modules/Sekolah/DaftarPpdb/DaftarPpdb.vue')),
  pendaftar_ppdb: defineAsyncComponent(
    () => import('@modules/Sekolah/PendaftarPpdb/PendaftarPpdb.vue'),
  ),
  pendaftar_ppdb_lulus: defineAsyncComponent(
    () => import('@modules/Sekolah/PendaftarPpdbLulus/PendaftarPpdbLulus.vue'),
  ),
  tahun_ajaran: defineAsyncComponent(() => import('@modules/Sekolah/TahunAjaran/TahunAjaran.vue')),
  gallery: defineAsyncComponent(() => import('@modules/Sekolah/Galeri/Galeri.vue')),
  agenda_kegiatan_sekolah: defineAsyncComponent(
    () => import('@modules/Sekolah/AgendaSekolah/AgendaSekolah.vue'),
  ),
  daftar_berita: defineAsyncComponent(
    () => import('@modules/Sekolah/DaftarBerita/DaftarBerita.vue'),
  ),
  riwayat_absensi_siswa: defineAsyncComponent(
    () => import('@modules/Sekolah/AbsensiSiswa/AbsensiSiswa.vue'),
  ),
  riwayat_absensi_mata_pelajaran: defineAsyncComponent(
    () => import('@modules/Sekolah/AbsensiMataPelajaran/AbsensiMataPelajaran.vue'),
  ),
  jenis_absensi_umum: defineAsyncComponent(
    () => import('@modules/Sekolah/JenisAbsensiUmum/JenisAbsensiUmum.vue'),
  ),
  jadwal_absensi_umum: defineAsyncComponent(
    () => import('@modules/Sekolah/JadwalAbsensiUmum/JadwalAbsensiUmum.vue'),
  ),
  laporan_ppdb: defineAsyncComponent(() => import('@modules/Sekolah/LaporanPpdb/LaporanPpdb.vue')),
  riwayat_pembayaran_spp: defineAsyncComponent(
    () => import('@modules/Sekolah/RiwayatPembayaranSPP/RiwayatPembayaranSPP.vue'),
  ),
  sistem_log: defineAsyncComponent(() => import('@modules/Sekolah/SistemLogs/SistemLogs.vue')),
  siswa_belum_bayar_spp: defineAsyncComponent(
    () => import('@modules/Sekolah/BelumBayarSPP/BelumBayarSPP.vue'),
  ),
  pembayaran_spp: defineAsyncComponent(
    () => import('@modules/Sekolah/PembayaranSPP/PembayaranSPP.vue'),
  ),
  ringkasan_pembayaran_spp: defineAsyncComponent(
    () => import('@modules/Sekolah/RingkasanPembayaranSPP/RingkasanPembayaranSPP.vue'),
  ),
  laporan_absensi: defineAsyncComponent(
    () => import('@modules/Sekolah/LaporanPresensi/LaporanPresensi.vue'),
  ),
  pengaturan: defineAsyncComponent(
    () => import('@modules/Sekolah/PengaturanUmum/PengaturanUmum.vue'),
  ),
  laporan_umum: defineAsyncComponent(() => import('@modules/Sekolah/LaporanUmum/LaporanUmum.vue')),
  settings_telegram: defineAsyncComponent(
    () => import('@modules/Sekolah/SettingTelegram/SettingTelegram.vue'),
  ),
  daftar_pengumuman: defineAsyncComponent(
    () => import('@modules/Sekolah/Pengumuman/Pengumuman.vue'),
  ),
  hero_settings: defineAsyncComponent(
    () => import('@modules/Sekolah/HeroSettings/HeroSettings.vue'),
  ),
  daftar_prestasi: defineAsyncComponent(() => import('@modules/Sekolah/Prestasi/Prestasi.vue')),
  visi_misi_tujuan: defineAsyncComponent(
    () => import('@modules/Sekolah/VisiMisiTujuan/VisiMisiTujuan.vue'),
  ),
  ekstrakulikuler: defineAsyncComponent(
    () => import('@modules/Sekolah/Ekstrakulikuler/Ekstrakulikuler.vue'),
  ),
  struktur_organisasi: defineAsyncComponent(
    () => import('@modules/Sekolah/StrukturOrganisasi/StrukturOrganisasi.vue'),
  ),
  jalur_ppdb: defineAsyncComponent(() => import('@modules/Sekolah/JalurPpdb/JalurPpdb.vue')),

  notFound: defineAsyncComponent(() => import('@modules/Sekolah/NotFound.vue')),
};
