import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { EmployeeAttendanceService } from './employee-attendance.service';

@Module({
  imports: [PrismaModule],
  providers: [EmployeeAttendanceService],
  exports: [EmployeeAttendanceService],
})
export class EmployeeAttendanceModule {}
