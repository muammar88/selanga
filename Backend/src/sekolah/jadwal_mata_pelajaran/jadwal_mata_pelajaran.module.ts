import { Module } from '@nestjs/common';
import { JadwalMataPelajaranService } from './jadwal_mata_pelajaran.service';
import { JadwalMataPelajaranController } from './jadwal_mata_pelajaran.controller';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [JadwalMataPelajaranController],
  providers: [JadwalMataPelajaranService],
})
export class JadwalMataPelajaranModule {}
