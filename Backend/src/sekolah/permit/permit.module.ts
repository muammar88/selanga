import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { PermitController } from './permit.controller';
import { PermitService } from './permit.service';

@Module({
  imports: [PrismaModule],
  controllers: [PermitController],
  providers: [PermitService],
})
export class PermitModule {}
