import { Module } from '@nestjs/common';
import { AuditModule } from 'src/common/audit/audit.module';
import { PrismaModule } from 'src/prisma/prisma.module';
import { ApkToolchainService } from './apk-toolchain.service';
import { MobileBuildWorkerService } from './mobile-build-worker.service';
import { SourceSnapshotService } from './source-snapshot.service';

@Module({
  imports: [PrismaModule, AuditModule],
  providers: [
    SourceSnapshotService,
    ApkToolchainService,
    MobileBuildWorkerService,
  ],
  exports: [SourceSnapshotService, ApkToolchainService, MobileBuildWorkerService],
})
export class MobileBuildModule {}
