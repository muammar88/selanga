import { Module } from '@nestjs/common';
import { AuditModule } from 'src/common/audit/audit.module';
import { PrismaModule } from 'src/prisma/prisma.module';
import { BroadcastsController } from './broadcasts.controller';
import { BroadcastsService } from './broadcasts.service';
import { SchoolNotificationsController } from './school-notifications.controller';

@Module({
  imports: [PrismaModule, AuditModule],
  controllers: [BroadcastsController, SchoolNotificationsController],
  providers: [BroadcastsService],
})
export class BroadcastsModule {}
