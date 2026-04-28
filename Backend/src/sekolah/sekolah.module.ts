import { Module, forwardRef } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { DaftarJurusanModule } from './daftar_jurusan/daftar_jurusan.module';
import { DaftarKelasModule } from './daftar_kelas/daftar_kelas.module';
import { DaftarRuanganModule } from './daftar_ruangan/daftar_ruangan.module';
import { GrupModule } from './grup/grup.module';
import { HariLiburModule } from './hari_libur/hari-libur.module';
import { HariLiburTahunanModule } from './hari_libur_tahunan/hari-libur-tahunan.module';
import { JabatanModule } from './jabatan/jabatan.module';
import { MataPelajaranModule } from './mata_pelajaran/mata_pelajaran.module';
import { PegawaiModule } from './pegawai/pegawai.module';
import { PermitModule } from './permit/permit.module';
import { PresensiModule } from './presensi/presensi.module';
import { SekolahController } from './sekolah.controller';
import { SekolahService } from './sekolah.service';
import { SppFeeModule } from './spp_fee/spp-fee.module';
import { WaktuKerjaModule } from './waktu_kerja/waktu-kerja.module';
import { JadwalMataPelajaranModule } from './jadwal_mata_pelajaran/jadwal-mata-pelajaran.module';
import { RingkasanModule } from './ringkasan/ringkasan.module';
import { PenggunaModule } from './pengguna/pengguna.module';
import { OrangTuaWaliModule } from './orang_tua_wali/orang_tua_wali.module';
import { PpdbModule } from './ppdb/ppdb.module';
import { PendaftarPpdbModule } from './pendaftar_ppdb/pendaftar_ppdb.module';
import { TahunAjaranModule } from './tahun_ajaran/tahun-ajaran.module';
import { PendaftarPpdbLulusModule } from './pendaftar_ppdb_lulus/pendaftar_ppdb_lulus.module';
import { GaleriModule } from './galeri/galeri.module';
import { AgendaSekolahModule } from './agenda_sekolah/agenda_sekolah.module';
import { DaftarBeritaModule } from './daftar_berita/daftar_berita.module';
import { SiswaModule } from './siswa/siswa.module';
import { AbsensiSiswaModule } from './absensi_siswa/absensi_siswa.module';
import { LaporanPpdbModule } from './laporan_ppdb/laporan_ppdb.module';


@Module({
  imports: [
    AuthModule,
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

  ],
  controllers: [SekolahController],
  providers: [SekolahService],
  exports: [SekolahService],
})
export class SekolahModule {}
