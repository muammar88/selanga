import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { JwtSekolahStrategy } from '../common/strategies/jwt.strategy';
import { PrismaModule } from 'src/prisma/prisma.module';
import { MemoryCacheModule } from 'src/common/memory-cache.module';

@Module({
  imports: [
    PrismaModule,
    PassportModule,
    MemoryCacheModule,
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
  providers: [AuthService, JwtSekolahStrategy],
  exports: [JwtModule, PassportModule],
})
export class AuthModule {}
