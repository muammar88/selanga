import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { SppFeeController } from './spp-fee.controller';
import { SppFeeService } from './spp-fee.service';

@Module({
  imports: [PrismaModule],
  controllers: [SppFeeController],
  providers: [SppFeeService],
})
export class SppFeeModule {}
