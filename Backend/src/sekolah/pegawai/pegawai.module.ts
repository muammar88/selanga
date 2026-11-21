import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { PegawaiController } from './pegawai.controller';
import { PegawaiService } from './pegawai.service';

@Module({
  imports: [PrismaModule],
  controllers: [PegawaiController],
  providers: [PegawaiService],
  exports: [PegawaiService],
})
export class PegawaiModule {}
