import { Module } from '@nestjs/common';
import { AuthModule as AdminAuthModule } from 'src/administrator/auth/auth.module';
import { PrismaModule } from 'src/prisma/prisma.module';
import { AuthModule as SekolahAuthModule } from 'src/sekolah/auth/auth.module';
import { UpdateProfileController } from './update-profile.controller';
import { UpdateProfileService } from './update-profile.service';

@Module({
  imports: [PrismaModule, AdminAuthModule, SekolahAuthModule],
  controllers: [UpdateProfileController],
  providers: [UpdateProfileService],
})
export class UpdateProfileModule {}
