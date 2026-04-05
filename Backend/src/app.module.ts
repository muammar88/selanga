import { Module } from '@nestjs/common';
// import { RouterModule } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { AdministratorModule } from './administrator/administrator.module';
import { MobileModule } from './mobile/mobile.module';
import { PrismaModule } from './prisma/prisma.module';
import { SekolahModule } from './sekolah/sekolah.module';
import { UpdateProfileModule } from './update_profile/update_profile.module';

@Module({
  imports: [
    AdministratorModule,
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', '..', 'uploads'),
      serveRoot: '/public',
    }),
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    UpdateProfileModule,
    PrismaModule,
    SekolahModule,
    MobileModule,
  ],
})
export class AppModule {}
