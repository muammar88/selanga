import { Module } from '@nestjs/common';
import { AuditModule } from 'src/common/audit/audit.module';
import { MobileBuildModule } from 'src/mobile-build/mobile-build.module';
import { PrismaModule } from 'src/prisma/prisma.module';
import { SchoolAppBuildsController } from './school-app-builds.controller';
import { SchoolAppBuildsService } from './school-app-builds.service';

@Module({
  imports: [PrismaModule, AuditModule, MobileBuildModule],
  controllers: [SchoolAppBuildsController],
  providers: [SchoolAppBuildsService],
})
export class SchoolAppBuildsModule {}
