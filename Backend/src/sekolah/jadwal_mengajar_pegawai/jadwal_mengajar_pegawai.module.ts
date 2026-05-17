import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { JadwalMengajarPegawaiController } from './jadwal_mengajar_pegawai.controller';
import { JadwalMengajarPegawaiService } from './jadwal_mengajar_pegawai.service';

@Module({
  imports: [PrismaModule],
  controllers: [JadwalMengajarPegawaiController],
  providers: [JadwalMengajarPegawaiService],
})
export class JadwalMengajarPegawaiModule {}
