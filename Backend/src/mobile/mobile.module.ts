import { Module } from '@nestjs/common';
import { MobileAttendanceModule } from './absensi/mobile-attendance.module';
import { AuthModule } from './auth/auth.module';
import { MobileReportModule } from './laporan/mobile-report.module';
import { MobileProfileModule } from './profil/mobile-profile.module';

@Module({
  imports: [
    AuthModule,
    MobileAttendanceModule,
    MobileReportModule,
    MobileProfileModule,
  ],
})
export class MobileModule {}
