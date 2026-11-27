import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { PrismaModule } from 'src/prisma/prisma.module';
import { AuditModule } from 'src/common/audit/audit.module';
import { MemoryCacheModule } from 'src/common/memory-cache.module';
import { memoryStorage } from 'multer';
import { SekolahController } from './sekolah.controller';
import { SchoolDeletionService } from './school-deletion.service';
import { SekolahService } from './sekolah.service';

@Module({
  imports: [
    PrismaModule,
    AuditModule,
    MemoryCacheModule,
    MulterModule.register({ storage: memoryStorage() }),
  ],
  controllers: [SekolahController],
  providers: [SekolahService, SchoolDeletionService],
})
export class SekolahModule {}
