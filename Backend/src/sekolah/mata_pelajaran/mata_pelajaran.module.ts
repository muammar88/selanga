import { Module } from '@nestjs/common';
import { MataPelajaranService } from './mata_pelajaran.service';
import { MataPelajaranController } from './mata_pelajaran.controller';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [MataPelajaranController],
  providers: [MataPelajaranService],
})
export class MataPelajaranModule {}
