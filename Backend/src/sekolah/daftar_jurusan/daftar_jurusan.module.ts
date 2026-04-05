import { Module } from '@nestjs/common';
import { DaftarJurusanService } from './daftar_jurusan.service';
import { DaftarJurusanController } from './daftar_jurusan.controller';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [DaftarJurusanController],
  providers: [DaftarJurusanService],
})
export class DaftarJurusanModule {}
