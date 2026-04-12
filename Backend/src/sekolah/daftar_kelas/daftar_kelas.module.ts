import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { DaftarKelasController } from './daftar_kelas.controller';
import { DaftarKelasService } from './daftar_kelas.service';

@Module({
  imports: [PrismaModule],
  controllers: [DaftarKelasController],
  providers: [DaftarKelasService],
  exports: [DaftarKelasService],
})
export class DaftarKelasModule {}
