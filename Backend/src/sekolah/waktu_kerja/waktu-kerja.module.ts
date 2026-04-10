import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { WaktuKerjaController } from './waktu-kerja.controller';
import { WaktuKerjaService } from './waktu-kerja.service';

@Module({
  imports: [PrismaModule],
  controllers: [WaktuKerjaController],
  providers: [WaktuKerjaService],
})
export class WaktuKerjaModule {}
