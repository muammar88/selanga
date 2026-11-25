import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { MobileReportAccessService } from './mobile-report-access.service';
import { MobileReportController } from './mobile-report.controller';
import { MobileReportService } from './mobile-report.service';
import { EmployeeAttendanceReportService } from '../../sekolah/laporan_presensi/employee-attendance-report.service';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [MobileReportController],
  providers: [
    MobileReportAccessService,
    MobileReportService,
    EmployeeAttendanceReportService,
  ],
  exports: [MobileReportAccessService],
})
export class MobileReportModule {}
