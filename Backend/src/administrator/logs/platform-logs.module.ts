import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { PlatformLogsController } from './platform-logs.controller';
import { PlatformLogsService } from './platform-logs.service';

@Module({
  imports: [PrismaModule],
  controllers: [PlatformLogsController],
  providers: [PlatformLogsService],
})
export class PlatformLogsModule {}
