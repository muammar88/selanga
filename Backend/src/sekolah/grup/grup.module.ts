import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { GrupController } from './grup.controller';
import { GrupService } from './grup.service';

@Module({
  imports: [PrismaModule],
  controllers: [GrupController],
  providers: [GrupService],
  exports: [GrupService],
})
export class GrupModule {}
