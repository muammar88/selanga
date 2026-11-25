import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { RingkasanController } from './ringkasan.controller';
import { RingkasanService } from './ringkasan.service';
import { EmployeeAttendanceReportService } from '../laporan_presensi/employee-attendance-report.service';

@Module({
  imports: [PrismaModule],
  controllers: [RingkasanController],
  providers: [RingkasanService, EmployeeAttendanceReportService],
})
export class RingkasanModule {}
