import { Module } from '@nestjs/common';
import { TahunAjaranService } from './tahun_ajaran.service';
import { TahunAjaranController } from './tahun_ajaran.controller';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [TahunAjaranController],
  providers: [TahunAjaranService],
})
export class TahunAjaranModule {}
