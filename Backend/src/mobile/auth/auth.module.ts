import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { PrismaModule } from 'src/prisma/prisma.module';
import { JwtMobileStrategy } from '../common/strategies/jwt.strategy';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

@Module({
  imports: [
    PrismaModule,
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET_MOBILE')!,
        signOptions: {
          expiresIn: Number(config.get<string>('JWT_EXPIRES_MOBILE') ?? 60),
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtMobileStrategy],
  exports: [JwtModule, PassportModule],
})
export class AuthModule {}
