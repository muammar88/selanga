import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { AdministratorController } from './administrator.controller';
import { AdministratorService } from './administrator.service';
import { AuthModule } from './auth/auth.module';
import { SekolahModule } from './sekolah/sekolah.module';
import { UserModule } from './user/user.module';
import { AdminLaporanUmumModule } from './laporan_umum/laporan_umum.module';

@Module({
  imports: [AuthModule, UserModule, PrismaModule, SekolahModule, AdminLaporanUmumModule],
  controllers: [AdministratorController],
  providers: [AdministratorService],
})
export class AdministratorModule {}
