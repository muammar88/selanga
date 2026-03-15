import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { UserModule } from './user/user.module';
import { SekolahModule } from './sekolah/sekolah.module';
import { AdministratorService } from './administrator.service';
import { AdministratorController } from './administrator.controller';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [AuthModule, UserModule, PrismaModule, SekolahModule],
  controllers: [AdministratorController],
  providers: [AdministratorService],
})
export class AdministratorModule {}
