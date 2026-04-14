import { Module } from '@nestjs/common';
import { HariLiburService } from './hari-libur.service';
import { HariLiburController } from './hari-libur.controller';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [HariLiburController],
  providers: [HariLiburService],
})
export class HariLiburModule {}
