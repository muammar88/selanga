import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { MobileProfileController } from './mobile-profile.controller';
import { MobileProfileService } from './mobile-profile.service';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [MobileProfileController],
  providers: [MobileProfileService],
})
export class MobileProfileModule {}
