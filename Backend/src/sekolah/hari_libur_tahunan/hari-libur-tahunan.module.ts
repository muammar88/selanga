import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { HariLiburTahunanController } from './hari-libur-tahunan.controller';
import { HariLiburTahunanService } from './hari-libur-tahunan.service';

@Module({
  imports: [PrismaModule],
  controllers: [HariLiburTahunanController],
  providers: [HariLiburTahunanService],
})
export class HariLiburTahunanModule {}
