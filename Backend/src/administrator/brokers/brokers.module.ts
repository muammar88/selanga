import { Module } from '@nestjs/common';
import { AuditModule } from 'src/common/audit/audit.module';
import { PrismaModule } from 'src/prisma/prisma.module';
import { BrokerFeesController } from './broker-fees.controller';
import { BrokerFeesService } from './broker-fees.service';
import {
  BrokerOptionsController,
  BrokersController,
} from './brokers.controller';
import { BrokersService } from './brokers.service';

@Module({
  imports: [PrismaModule, AuditModule],
  controllers: [
    BrokersController,
    BrokerOptionsController,
    BrokerFeesController,
  ],
  providers: [BrokersService, BrokerFeesService],
  exports: [BrokerFeesService],
})
export class BrokersModule {}
