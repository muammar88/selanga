import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { BeritaController } from './berita.controller';
import { BeritaService } from './berita.service';

@Module({
  imports: [PrismaModule],
  controllers: [BeritaController],
  providers: [BeritaService],
})
export class BeritaModule {}
