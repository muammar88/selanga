import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { PpdbPublicController } from './ppdb.controller';
import { PpdbPublicService } from './ppdb.service';
import { PpdbStorageService } from './ppdb-storage.service';

@Module({
  imports: [PrismaModule],
  controllers: [PpdbPublicController],
  providers: [PpdbPublicService, PpdbStorageService],
  exports: [PpdbStorageService],
})
export class PpdbPublicModule {}
