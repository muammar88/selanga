import { Module, forwardRef } from '@nestjs/common';
import { PendaftarPpdbLulusController } from './pendaftar_ppdb_lulus.controller';
import { PendaftarPpdbLulusService } from './pendaftar_ppdb_lulus.service';
import { SekolahModule } from '../sekolah.module';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [PrismaModule, forwardRef(() => SekolahModule)],
  controllers: [PendaftarPpdbLulusController],
  providers: [PendaftarPpdbLulusService]
})
export class PendaftarPpdbLulusModule {}
