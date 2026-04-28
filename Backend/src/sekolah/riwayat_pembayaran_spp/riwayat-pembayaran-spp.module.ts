import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { RiwayatPembayaranSppController } from './riwayat-pembayaran-spp.controller';
import { RiwayatPembayaranSppService } from './riwayat-pembayaran-spp.service';

@Module({
  imports: [PrismaModule],
  controllers: [RiwayatPembayaranSppController],
  providers: [RiwayatPembayaranSppService],
})
export class RiwayatPembayaranSppModule {}
