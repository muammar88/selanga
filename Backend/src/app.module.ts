import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ServeStaticModule } from '@nestjs/serve-static';
import { ThrottlerModule } from '@nestjs/throttler';
import { join } from 'path';
import { AdministratorModule } from './administrator/administrator.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { CorsService } from './common/service/cors.service';
import { MemoryCacheService } from './common/service/memory-cache.service';
import { MobileModule } from './mobile/mobile.module';
import { PrismaModule } from './prisma/prisma.module';
import { PublicModule } from './public/public.module';
import { SekolahModule } from './sekolah/sekolah.module';
import { UpdateProfileModule } from './update_profile/update-profile.module';

// Refreshing module registration
@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // 1 minute
        limit: 60, // requests per minute
      },
    ]),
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
    PublicModule,
  ],
  providers: [
    CorsService,
    MemoryCacheService,
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
    AppService,
  ],
  controllers: [AppController],
  exports: [CorsService, MemoryCacheService],
})
export class AppModule {}
