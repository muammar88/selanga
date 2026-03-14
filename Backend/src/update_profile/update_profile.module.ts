import { Module } from '@nestjs/common';
import { UpdateProfileService } from './update_profile.service';
import { UpdateProfileController } from './update_profile.controller';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [UpdateProfileController],
  providers: [UpdateProfileService],
})
export class UpdateProfileModule {}
