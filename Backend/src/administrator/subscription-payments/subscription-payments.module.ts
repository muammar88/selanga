import { Module } from '@nestjs/common';
import { AuditModule } from 'src/common/audit/audit.module';
import { PrismaModule } from 'src/prisma/prisma.module';
import { SubscriptionPaymentsController } from './subscription-payments.controller';
import { SubscriptionPaymentsService } from './subscription-payments.service';
import { SubscriptionPeriodService } from './subscription-period.service';
import { BrokersModule } from '../brokers/brokers.module';

@Module({
  imports: [PrismaModule, AuditModule, BrokersModule],
  controllers: [SubscriptionPaymentsController],
  providers: [SubscriptionPaymentsService, SubscriptionPeriodService],
  exports: [SubscriptionPaymentsService, SubscriptionPeriodService],
})
export class SubscriptionPaymentsModule {}
