import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { JadwalAbsensiUmumController } from './jadwal-absensi-umum.controller';
import { JadwalAbsensiUmumService } from './jadwal-absensi-umum.service';

@Module({
  imports: [PrismaModule],
  controllers: [JadwalAbsensiUmumController],
  providers: [JadwalAbsensiUmumService],
})
export class JadwalAbsensiUmumModule {}
