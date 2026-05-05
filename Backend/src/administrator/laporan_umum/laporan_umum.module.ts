import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { AdminLaporanUmumController } from './laporan_umum.controller';
import { LaporanUmumService } from '../../sekolah/laporan_umum/laporan_umum.service';

@Module({
  imports: [PrismaModule],
  controllers: [AdminLaporanUmumController],
  providers: [LaporanUmumService],
})
export class AdminLaporanUmumModule {}
