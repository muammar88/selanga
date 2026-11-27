import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { AdministratorController } from './administrator.controller';
import { AdministratorService } from './administrator.service';
import { AuthModule } from './auth/auth.module';
import { AdminLaporanUmumModule } from './laporan_umum/laporan_umum.module';
import { MediaUploadModule } from './media-upload/media-upload.module';
import { SekolahModule } from './sekolah/sekolah.module';
import { UserModule } from './user/user.module';
import { PlatformLogsModule } from './logs/platform-logs.module';
import { SubscriptionPaymentsModule } from './subscription-payments/subscription-payments.module';
import { AdministratorRingkasanModule } from './ringkasan/administrator-ringkasan.module';
import { SchoolAppBuildsModule } from './school-app-builds/school-app-builds.module';

@Module({
  imports: [
    AuthModule,
    UserModule,
    PrismaModule,
    SekolahModule,
    AdminLaporanUmumModule,
    MediaUploadModule,
    PlatformLogsModule,
    SubscriptionPaymentsModule,
    AdministratorRingkasanModule,
    SchoolAppBuildsModule,
  ],
  controllers: [AdministratorController],
  providers: [AdministratorService],
})
export class AdministratorModule {}
