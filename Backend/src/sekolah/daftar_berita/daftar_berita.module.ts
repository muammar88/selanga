import { Module } from '@nestjs/common';
import { DaftarBeritaService } from './daftar_berita.service';
import { DaftarBeritaController } from './daftar_berita.controller';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [DaftarBeritaController],
  providers: [DaftarBeritaService],
  exports: [DaftarBeritaService],
})
export class DaftarBeritaModule {}
