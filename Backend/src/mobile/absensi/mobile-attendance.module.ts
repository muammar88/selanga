import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { EmployeeAttendanceModule } from 'src/sekolah/presensi_pegawai/employee-attendance.module';
import { AuthModule } from '../auth/auth.module';
import { MobileEmployeeAttendanceController } from './mobile-employee-attendance.controller';
import { MobileStudentAttendanceController } from './mobile-student-attendance.controller';
import { MobileStudentAttendanceService } from './mobile-student-attendance.service';

@Module({
  imports: [PrismaModule, AuthModule, EmployeeAttendanceModule],
  controllers: [
    MobileEmployeeAttendanceController,
    MobileStudentAttendanceController,
  ],
  providers: [MobileStudentAttendanceService],
})
export class MobileAttendanceModule {}
