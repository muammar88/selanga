import { Module, forwardRef } from '@nestjs/common';
import { LaporanPresensiService } from './laporan_presensi.service';
import { LaporanPresensiController } from './laporan_presensi.controller';
import { PrismaModule } from 'src/prisma/prisma.module';
import { SekolahModule } from '../sekolah.module';

@Module({
  imports: [PrismaModule, forwardRef(() => SekolahModule)],
  controllers: [LaporanPresensiController],
  providers: [LaporanPresensiService],
})
export class LaporanPresensiModule {}
