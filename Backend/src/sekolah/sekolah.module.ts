import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { PegawaiModule } from './pegawai/pegawai.module';
import { SekolahController } from './sekolah.controller';
import { SekolahService } from './sekolah.service';
import { JabatanModule } from './jabatan/jabatan.module';

@Module({
  imports: [AuthModule, PegawaiModule, JabatanModule, PrismaModule],
  controllers: [SekolahController],
  providers: [SekolahService],
})
export class SekolahModule {}
