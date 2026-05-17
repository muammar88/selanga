import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { ProfilPegawaiController } from './profil_pegawai.controller';
import { ProfilPegawaiService } from './profil_pegawai.service';

@Module({
  imports: [PrismaModule],
  controllers: [ProfilPegawaiController],
  providers: [ProfilPegawaiService],
})
export class ProfilPegawaiModule {}
