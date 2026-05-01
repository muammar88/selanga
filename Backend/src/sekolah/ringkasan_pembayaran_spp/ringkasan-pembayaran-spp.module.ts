import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { RingkasanPembayaranSppController } from './ringkasan-pembayaran-spp.controller';
import { RingkasanPembayaranSppService } from './ringkasan-pembayaran-spp.service';

@Module({
  imports: [PrismaModule],
  controllers: [RingkasanPembayaranSppController],
  providers: [RingkasanPembayaranSppService],
  exports: [RingkasanPembayaranSppService],
})
export class RingkasanPembayaranSppModule {}
