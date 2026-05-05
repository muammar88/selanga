import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { LaporanUmumService } from './laporan_umum.service';
import { LaporanUmumController } from './laporan_umum.controller';

@Module({
  imports: [PrismaModule],
  controllers: [LaporanUmumController],
  providers: [LaporanUmumService]
})
export class LaporanUmumModule {}
