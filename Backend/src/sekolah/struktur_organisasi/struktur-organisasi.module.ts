import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { StrukturOrganisasiController } from './struktur-organisasi.controller';
import { StrukturOrganisasiService } from './struktur-organisasi.service';

@Module({
  imports: [PrismaModule],
  controllers: [StrukturOrganisasiController],
  providers: [StrukturOrganisasiService],
  exports: [StrukturOrganisasiService],
})
export class StrukturOrganisasiModule {}
