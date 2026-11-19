import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { PresensiPegawaiController } from './presensi_pegawai.controller';
import { PresensiPegawaiService } from './presensi_pegawai.service';
import { PresensiModule } from '../presensi/presensi.module';

@Module({
  imports: [PrismaModule, PresensiModule],
  controllers: [PresensiPegawaiController],
  providers: [PresensiPegawaiService],
})
export class PresensiPegawaiModule {}
