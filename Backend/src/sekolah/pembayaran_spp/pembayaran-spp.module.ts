import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { PembayaranSppController } from './pembayaran-spp.controller';
import { PembayaranSppService } from './pembayaran-spp.service';

@Module({
  imports: [PrismaModule],
  controllers: [PembayaranSppController],
  providers: [PembayaranSppService],
  exports: [PembayaranSppService],
})
export class PembayaranSppModule {}
