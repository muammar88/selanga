import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { EkstrakulikulerController } from './ekstrakulikuler.controller';
import { EkstrakulikulerService } from './ekstrakulikuler.service';

@Module({
  imports: [PrismaModule],
  controllers: [EkstrakulikulerController],
  providers: [EkstrakulikulerService],
  exports: [EkstrakulikulerService],
})
export class EkstrakulikulerModule {}
