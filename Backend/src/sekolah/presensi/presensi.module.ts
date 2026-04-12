import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { PresensiController } from './presensi.controller';
import { PresensiService } from './presensi.service';
import { IsPegawaiExist } from './validators/is-pegawai-exist.validator';

@Module({
  imports: [PrismaModule],
  controllers: [PresensiController],
  providers: [PresensiService, IsPegawaiExist],
})
export class PresensiModule {}
