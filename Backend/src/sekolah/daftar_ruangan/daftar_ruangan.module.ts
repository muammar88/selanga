import { Module } from '@nestjs/common';
import { DaftarRuanganService } from './daftar_ruangan.service';
import { DaftarRuanganController } from './daftar_ruangan.controller';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [DaftarRuanganController],
  providers: [DaftarRuanganService],
})
export class DaftarRuanganModule {}
