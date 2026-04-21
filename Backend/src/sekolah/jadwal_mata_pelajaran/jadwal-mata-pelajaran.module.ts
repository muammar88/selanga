import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { JadwalMataPelajaranController } from './jadwal-mata-pelajaran.controller';
import { JadwalMataPelajaranService } from './jadwal-mata-pelajaran.service';

@Module({
  imports: [PrismaModule],
  controllers: [JadwalMataPelajaranController],
  providers: [JadwalMataPelajaranService],
})
export class JadwalMataPelajaranModule {}
