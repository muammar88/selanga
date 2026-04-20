import { Module, forwardRef } from '@nestjs/common';
import { PendaftarPpdbService } from './pendaftar_ppdb.service';
import { PendaftarPpdbController } from './pendaftar_ppdb.controller';
import { PrismaModule } from 'src/prisma/prisma.module';
import { SekolahModule } from '../sekolah.module';

@Module({
  imports: [
    PrismaModule,
    forwardRef(() => SekolahModule), // 🔥 pakai ini juga
  ],
  controllers: [PendaftarPpdbController],
  providers: [PendaftarPpdbService],
})
export class PendaftarPpdbModule {}
