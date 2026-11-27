import { Module, forwardRef } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { PrismaModule } from 'src/prisma/prisma.module';
import { AuditModule } from 'src/common/audit/audit.module';
import { AbsensiSiswaModule } from './absensi_siswa/absensi_siswa.module';
import { AgendaSekolahModule } from './agenda_sekolah/agenda_sekolah.module';
import { AuthModule } from './auth/auth.module';
import { BelumBayarSppModule } from './belum_bayar_spp/belum-bayar-spp.module';
import { ActivityLoggerInterceptor } from './common/interceptors/activity-logger.interceptor';
import { DaftarBeritaModule } from './daftar_berita/daftar_berita.module';
import { DaftarJurusanModule } from './daftar_jurusan/daftar_jurusan.module';
import { DaftarKelasModule } from './daftar_kelas/daftar_kelas.module';
import { DaftarRuanganModule } from './daftar_ruangan/daftar_ruangan.module';
import { GaleriModule } from './galeri/galeri.module';
import { GrupModule } from './grup/grup.module';
import { HariLiburModule } from './hari_libur/hari-libur.module';
import { HariLiburTahunanModule } from './hari_libur_tahunan/hari-libur-tahunan.module';
import { JabatanModule } from './jabatan/jabatan.module';
import { JadwalAbsensiUmumModule } from './jadwal_absensi_umum/jadwal-absensi-umum.module';
import { JadwalMataPelajaranModule } from './jadwal_mata_pelajaran/jadwal-mata-pelajaran.module';
import { LaporanPpdbModule } from './laporan_ppdb/laporan_ppdb.module';
import { LaporanPresensiModule } from './laporan_presensi/laporan_presensi.module';
import { LaporanUmumModule } from './laporan_umum/laporan_umum.module';
import { MataPelajaranModule } from './mata_pelajaran/mata_pelajaran.module';
import { OrangTuaWaliModule } from './orang_tua_wali/orang_tua_wali.module';
import { PegawaiModule } from './pegawai/pegawai.module';
import { PembayaranSppModule } from './pembayaran_spp/pembayaran-spp.module';
import { PendaftarPpdbModule } from './pendaftar_ppdb/pendaftar_ppdb.module';
import { PendaftarPpdbLulusModule } from './pendaftar_ppdb_lulus/pendaftar_ppdb_lulus.module';
import { PengaturanUmumModule } from './pengaturan_umum/pengaturan-umum.module';
import { PengaturanKartuSiswaModule } from './pengaturan_kartu_siswa/pengaturan-kartu-siswa.module';
import { PenggunaModule } from './pengguna/pengguna.module';
import { PengumumanModule } from './pengumuman/pengumuman.module';
import { PermitModule } from './permit/permit.module';
import { PpdbModule } from './ppdb/ppdb.module';
import { PresensiModule } from './presensi/presensi.module';
import { RingkasanModule } from './ringkasan/ringkasan.module';
import { RingkasanPembayaranSppModule } from './ringkasan_pembayaran_spp/ringkasan-pembayaran-spp.module';
import { RiwayatPembayaranSppModule } from './riwayat_pembayaran_spp/riwayat-pembayaran-spp.module';
import { SekolahController } from './sekolah.controller';
import { SekolahService } from './sekolah.service';
import { SettingTelegramModule } from './setting_telegram/setting-telegram.module';
import { SistemLogsModule } from './sistem_logs/sistem-logs.module';
import { SiswaModule } from './siswa/siswa.module';
import { SppFeeModule } from './spp_fee/spp-fee.module';
import { TahunAjaranModule } from './tahun_ajaran/tahun-ajaran.module';
import { WaktuKerjaModule } from './waktu_kerja/waktu-kerja.module';
import { AuthPegawaiModule } from './auth_pegawai/auth_pegawai.module';
import { ProfilPegawaiModule } from './profil_pegawai/profil_pegawai.module';
import { DashboardPegawaiModule } from './dashboard_pegawai/dashboard_pegawai.module';
import { PresensiPegawaiModule } from './presensi_pegawai/presensi_pegawai.module';
import { JadwalMengajarPegawaiModule } from './jadwal_mengajar_pegawai/jadwal_mengajar_pegawai.module';
import { PengumumanPegawaiModule } from './pengumuman_pegawai/pengumuman_pegawai.module';
import { VisimisitujuanModule } from './visimisitujuan/visimisitujuan.module';
import { EkstrakulikulerModule } from './ekstrakulikuler/ekstrakulikuler.module';
import { StrukturOrganisasiModule } from './struktur_organisasi/struktur-organisasi.module';
import { JalurPpdbModule } from './jalur_ppdb/jalur-ppdb.module';
import { JenisAbsensiUmumModule } from './jenis_absensi_umum/jenis-absensi-umum.module';

@Module({
  imports: [
    AuthModule,
    AuthPegawaiModule,
    DashboardPegawaiModule,
    PresensiPegawaiModule,
    ProfilPegawaiModule,
    JadwalMengajarPegawaiModule,
    PengumumanPegawaiModule,
    PegawaiModule,
    MataPelajaranModule,
    JabatanModule,
    DaftarRuanganModule,
    DaftarJurusanModule,
    DaftarKelasModule,
    WaktuKerjaModule,
    PermitModule,
    PresensiModule,
    HariLiburModule,
    HariLiburTahunanModule,
    PrismaModule,
    AuditModule,
    JadwalMataPelajaranModule,
    RingkasanModule,
    GrupModule,
    SppFeeModule,
    PenggunaModule,
    forwardRef(() => OrangTuaWaliModule),
    forwardRef(() => PpdbModule),
    forwardRef(() => PendaftarPpdbModule),
    TahunAjaranModule,
    PendaftarPpdbLulusModule,
    GaleriModule,
    AgendaSekolahModule,
    DaftarBeritaModule,
    SiswaModule,
    AbsensiSiswaModule,
    LaporanPpdbModule,
    RiwayatPembayaranSppModule,
    SistemLogsModule,
    BelumBayarSppModule,
    PembayaranSppModule,
    RingkasanPembayaranSppModule,
    forwardRef(() => LaporanPresensiModule),
    PengaturanUmumModule,
    PengaturanKartuSiswaModule,
    LaporanUmumModule,
    SettingTelegramModule,
    PengumumanModule,
    VisimisitujuanModule,
    EkstrakulikulerModule,
    StrukturOrganisasiModule,
    JalurPpdbModule,
    JenisAbsensiUmumModule,
    JadwalAbsensiUmumModule,
  ],
  controllers: [SekolahController],
  providers: [
    SekolahService,
    {
      provide: APP_INTERCEPTOR,
      useClass: ActivityLoggerInterceptor,
    },
  ],
  exports: [SekolahService],
})
export class SekolahModule {}
