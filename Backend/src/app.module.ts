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
import { SchoolTenantWriteInterceptor } from './common/interceptors/school-tenant-write.interceptor';
import { SchoolDashboardRoleInterceptor } from './common/interceptors/school-dashboard-role.interceptor';
import { PaginationBoundsInterceptor } from './common/interceptors/pagination-bounds.interceptor';
import { CorsService } from './common/service/cors.service';
import { MemoryCacheModule } from './common/memory-cache.module';
import { MobileModule } from './mobile/mobile.module';
import { PrismaModule } from './prisma/prisma.module';
import { PublicModule } from './public/public.module';
import { SekolahModule } from './sekolah/sekolah.module';
import { UpdateProfileModule } from './update_profile/update-profile.module';
import { PpdbPublicFilesSecurityModule } from './common/security/ppdb-public-files.module';
import { AdminAccessPolicyModule } from './administrator/common/admin-access-policy.module';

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
    AdminAccessPolicyModule,
    PpdbPublicFilesSecurityModule,
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'uploads'),
      serveRoot: '/public',
    }),
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    UpdateProfileModule,
    PrismaModule,
    MemoryCacheModule,
    SekolahModule,
    MobileModule,
    PublicModule,
  ],
  providers: [
    CorsService,
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: SchoolDashboardRoleInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: PaginationBoundsInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: SchoolTenantWriteInterceptor,
    },
    AppService,
  ],
  controllers: [AppController],
  exports: [CorsService],
})
export class AppModule {}
