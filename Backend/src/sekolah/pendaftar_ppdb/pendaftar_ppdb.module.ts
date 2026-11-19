import { Module, forwardRef } from '@nestjs/common';
import { PendaftarPpdbService } from './pendaftar_ppdb.service';
import { PendaftarPpdbController } from './pendaftar_ppdb.controller';
import { PrismaModule } from 'src/prisma/prisma.module';
import { SekolahModule } from '../sekolah.module';
import { PpdbPublicModule } from 'src/public/ppdb/ppdb.module';

@Module({
  imports: [
    PrismaModule,
    PpdbPublicModule,
    forwardRef(() => SekolahModule), // 🔥 pakai ini juga
  ],
  controllers: [PendaftarPpdbController],
  providers: [PendaftarPpdbService],
})
export class PendaftarPpdbModule {}
