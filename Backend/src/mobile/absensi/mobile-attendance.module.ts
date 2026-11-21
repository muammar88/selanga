import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { MobileEmployeeAttendanceController } from './mobile-employee-attendance.controller';
import { MobileEmployeeAttendanceService } from './mobile-employee-attendance.service';
import { MobileStudentAttendanceController } from './mobile-student-attendance.controller';
import { MobileStudentAttendanceService } from './mobile-student-attendance.service';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [
    MobileEmployeeAttendanceController,
    MobileStudentAttendanceController,
  ],
  providers: [MobileEmployeeAttendanceService, MobileStudentAttendanceService],
})
export class MobileAttendanceModule {}
