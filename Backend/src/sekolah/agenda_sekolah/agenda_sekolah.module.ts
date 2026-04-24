import { Module } from '@nestjs/common';
import { AgendaSekolahService } from './agenda_sekolah.service';
import { AgendaSekolahController } from './agenda_sekolah.controller';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [AgendaSekolahController],
  providers: [AgendaSekolahService],
  exports: [AgendaSekolahService],
})
export class AgendaSekolahModule {}
