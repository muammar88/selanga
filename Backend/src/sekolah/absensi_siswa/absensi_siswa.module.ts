import { Module } from '@nestjs/common';
import { AbsensiSiswaService } from './absensi_siswa.service';
import { AbsensiSiswaController } from './absensi_siswa.controller';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [AbsensiSiswaController],
  providers: [AbsensiSiswaService],
  exports: [AbsensiSiswaService],
})
export class AbsensiSiswaModule {}
