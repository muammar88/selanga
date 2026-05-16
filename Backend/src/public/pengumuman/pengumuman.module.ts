import { Module } from '@nestjs/common';
import { PengumumanController } from './pengumuman.controller';
import { PengumumanService } from './pengumuman.service';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [PengumumanController],
  providers: [PengumumanService],
  exports: [PengumumanService],
})
export class PengumumanModule {}
