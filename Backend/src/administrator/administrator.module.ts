import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { AdministratorController } from './administrator.controller';
import { AdministratorService } from './administrator.service';
import { AuthModule } from './auth/auth.module';
import { AdminLaporanUmumModule } from './laporan_umum/laporan_umum.module';
import { MediaUploadModule } from './media-upload/media-upload.module';
import { SekolahModule } from './sekolah/sekolah.module';
import { UserModule } from './user/user.module';

@Module({
  imports: [
    AuthModule,
    UserModule,
    PrismaModule,
    SekolahModule,
    AdminLaporanUmumModule,
    MediaUploadModule,
  ],
  controllers: [AdministratorController],
  providers: [AdministratorService],
})
export class AdministratorModule {}
