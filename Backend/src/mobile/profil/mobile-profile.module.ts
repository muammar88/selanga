import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { MobileReportModule } from '../laporan/mobile-report.module';
import { MobileProfileController } from './mobile-profile.controller';
import { MobileProfileService } from './mobile-profile.service';

@Module({
  imports: [PrismaModule, AuthModule, MobileReportModule],
  controllers: [MobileProfileController],
  providers: [MobileProfileService],
})
export class MobileProfileModule {}
