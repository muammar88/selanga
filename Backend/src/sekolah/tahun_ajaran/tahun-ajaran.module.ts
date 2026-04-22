import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { TahunAjaranController } from './tahun-ajaran.controller';
import { TahunAjaranService } from './tahun-ajaran.service';

@Module({
  imports: [PrismaModule],
  controllers: [TahunAjaranController],
  providers: [TahunAjaranService],
})
export class TahunAjaranModule {}
