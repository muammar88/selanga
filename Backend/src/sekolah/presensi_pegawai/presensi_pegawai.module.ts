import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { PresensiPegawaiController } from './presensi_pegawai.controller';
import { PresensiPegawaiService } from './presensi_pegawai.service';
import { PresensiModule } from '../presensi/presensi.module';
import { EmployeeAttendanceModule } from './employee-attendance.module';

@Module({
  imports: [PrismaModule, PresensiModule, EmployeeAttendanceModule],
  controllers: [PresensiPegawaiController],
  providers: [PresensiPegawaiService],
})
export class PresensiPegawaiModule {}
