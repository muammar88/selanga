import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { PpdbPublicController } from './ppdb.controller';
import { PpdbPublicService } from './ppdb.service';

@Module({
  imports: [PrismaModule],
  controllers: [PpdbPublicController],
  providers: [PpdbPublicService],
})
export class PpdbPublicModule {}
