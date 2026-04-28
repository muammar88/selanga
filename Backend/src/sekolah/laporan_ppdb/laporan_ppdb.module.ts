import { Module } from '@nestjs/common';
import { LaporanPpdbController } from './laporan_ppdb.controller';
import { LaporanPpdbService } from './laporan_ppdb.service';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [LaporanPpdbController],
  providers: [LaporanPpdbService],
  exports: [LaporanPpdbService],
})
export class LaporanPpdbModule {}
