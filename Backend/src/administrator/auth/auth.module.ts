import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { UserModule } from '../user/user.module';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { JwtAdminStrategy } from '../common/strategies/jwt.strategy';
import { PrismaModule } from 'src/prisma/prisma.module';
import { AdminMfaService } from './mfa.service';
import { AdminSessionService } from './admin-session.service';
import { AuditModule } from 'src/common/audit/audit.module';
import { TotpService } from './totp.service';

@Module({
  imports: [
    UserModule,
    PrismaModule,
    AuditModule,
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get<string>('JWT_SECRET')!,
        signOptions: {
          expiresIn: Number(config.get<string>('JWT_EXPIRES') ?? 60),
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    AdminSessionService,
    AdminMfaService,
    TotpService,
    JwtAdminStrategy,
  ],
  exports: [
    JwtModule,
    PassportModule,
    AdminSessionService,
    AdminMfaService,
  ],
})
export class AuthModule {}
