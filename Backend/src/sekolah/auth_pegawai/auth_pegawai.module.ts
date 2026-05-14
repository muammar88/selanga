import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthPegawaiController } from './auth_pegawai.controller';
import { AuthPegawaiService } from './auth_pegawai.service';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [
    PrismaModule,
    JwtModule.register({}),
  ],
  controllers: [AuthPegawaiController],
  providers: [AuthPegawaiService],
  exports: [AuthPegawaiService],
})
export class AuthPegawaiModule {}
