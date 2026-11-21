import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { JenisAbsensiUmumController } from './jenis-absensi-umum.controller';
import { JenisAbsensiUmumService } from './jenis-absensi-umum.service';

@Module({
  imports: [PrismaModule],
  controllers: [JenisAbsensiUmumController],
  providers: [JenisAbsensiUmumService],
})
export class JenisAbsensiUmumModule {}
