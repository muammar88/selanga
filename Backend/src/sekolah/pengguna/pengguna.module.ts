import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { PenggunaService } from './pengguna.service';
import { PenggunaController } from './pengguna.controller';

@Module({
  imports: [PrismaModule],
  controllers: [PenggunaController],
  providers: [PenggunaService],
  exports: [PenggunaService],
})
export class PenggunaModule {}
