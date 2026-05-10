import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { CorsService } from './common/service/cors.service';
import { AdministratorModule } from './administrator/administrator.module';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { MobileModule } from './mobile/mobile.module';
import { PrismaModule } from './prisma/prisma.module';
import { SekolahModule } from './sekolah/sekolah.module';
import { UpdateProfileModule } from './update_profile/update-profile.module';
import { PublicLandingModule } from './public-landing/public-landing.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';

// Refreshing module registration
@Module({
  imports: [
    AdministratorModule,
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'uploads'),
      serveRoot: '/public',
    }),
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    UpdateProfileModule,
    PrismaModule,
    SekolahModule,
    MobileModule,
    PublicLandingModule,
  ],
  providers: [
    CorsService,
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
    AppService,
  ],
  controllers: [AppController],
  exports: [CorsService],
})
export class AppModule {}
