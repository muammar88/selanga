import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { MataPelajaranModule } from './mata_pelajaran/mata_pelajaran.module';
import { PegawaiModule } from './pegawai/pegawai.module';
import { SekolahController } from './sekolah.controller';
import { SekolahService } from './sekolah.service';
import { JabatanModule } from './jabatan/jabatan.module';
import { DaftarRuanganModule } from './daftar_ruangan/daftar_ruangan.module';
import { DaftarJurusanModule } from './daftar_jurusan/daftar_jurusan.module';
import { DaftarKelasModule } from './daftar_kelas/daftar_kelas.module';
import { WaktuKerjaModule } from './waktu_kerja/waktu-kerja.module';
import { PermitModule } from './permit/permit.module';
import { PresensiModule } from './presensi/presensi.module';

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
    PrismaModule,
  ],
  controllers: [SekolahController],
  providers: [SekolahService],
})
export class SekolahModule {}
