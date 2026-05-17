import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { DashboardPegawaiController } from './dashboard_pegawai.controller';
import { DashboardPegawaiService } from './dashboard_pegawai.service';

@Module({
  imports: [PrismaModule],
  controllers: [DashboardPegawaiController],
  providers: [DashboardPegawaiService],
})
export class DashboardPegawaiModule {}
