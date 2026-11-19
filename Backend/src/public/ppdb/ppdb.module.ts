import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { PpdbPublicController } from './ppdb.controller';
import { PpdbPublicService } from './ppdb.service';
import { PpdbStorageService } from './ppdb-storage.service';
import { PpdbRegistrationWindowService } from './ppdb-registration-window.service';

@Module({
  imports: [PrismaModule],
  controllers: [PpdbPublicController],
  providers: [
    PpdbPublicService,
    PpdbStorageService,
    PpdbRegistrationWindowService,
  ],
  exports: [PpdbStorageService, PpdbRegistrationWindowService],
})
export class PpdbPublicModule {}
