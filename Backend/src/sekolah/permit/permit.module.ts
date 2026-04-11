import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { PermitController } from './permit.controller';
import { PermitService } from './permit.service';
import { IsPegawaiExist } from './validators/is-pegawai-exist.validator';

@Module({
  imports: [PrismaModule],
  controllers: [PermitController],
  providers: [PermitService, IsPegawaiExist],
})
export class PermitModule {}
