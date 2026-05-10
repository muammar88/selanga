import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { PublicLandingController } from './public-landing.controller';
import { PublicLandingService } from './public-landing.service';

@Module({
  imports: [PrismaModule],
  controllers: [PublicLandingController],
  providers: [PublicLandingService],
})
export class PublicLandingModule {}
