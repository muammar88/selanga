import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { PrismaModule } from 'src/prisma/prisma.module';
import { JwtMobileStrategy } from '../common/strategies/jwt.strategy';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { loadMobileJwtConfig } from './mobile-auth.config';

@Module({
  imports: [
    PrismaModule,
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const mobileJwt = loadMobileJwtConfig(config);
        return {
          secret: mobileJwt.accessSecret,
          signOptions: {
            expiresIn: mobileJwt.accessExpiresIn as never,
          },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtMobileStrategy],
  exports: [JwtModule, PassportModule],
})
export class AuthModule {}
