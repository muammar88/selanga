import { Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module';
import { SekolahService } from './sekolah.service';
import { SekolahController } from './sekolah.controller';
import { PrismaModule } from 'src/prisma/prisma.module';
import { MataPelajaranModule } from './mata_pelajaran/mata_pelajaran.module';

@Module({
  imports: [AuthModule, PrismaModule, MataPelajaranModule],
  controllers: [SekolahController],
  providers: [SekolahService],
})
export class SekolahModule {}
