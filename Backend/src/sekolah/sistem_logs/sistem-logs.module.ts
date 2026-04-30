import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { SistemLogsController } from './sistem-logs.controller';
import { SistemLogsService } from './sistem-logs.service';

@Module({
  imports: [PrismaModule],
  controllers: [SistemLogsController],
  providers: [SistemLogsService],
  exports: [SistemLogsService],
})
export class SistemLogsModule {}
