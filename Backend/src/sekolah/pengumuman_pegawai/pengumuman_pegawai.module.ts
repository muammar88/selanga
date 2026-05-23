import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { PengumumanPegawaiController } from './pengumuman_pegawai.controller';
import { PengumumanPegawaiService } from './pengumuman_pegawai.service';

@Module({
  imports: [PrismaModule],
  controllers: [PengumumanPegawaiController],
  providers: [PengumumanPegawaiService],
})
export class PengumumanPegawaiModule {}
