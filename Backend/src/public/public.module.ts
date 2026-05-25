import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { AgendaPublicModule } from './agenda/agenda.module';
import { BeritaModule } from './berita/berita.module';
import { PengumumanModule } from './pengumuman/pengumuman.module';
import { GalleryModule } from './gallery/gallery.module';
import { StrukturModule } from './struktur/struktur.module';
import { PpdbPublicModule } from './ppdb/ppdb.module';
import { PublicController } from './public.controller';
import { PublicService } from './public.service';

@Module({
  imports: [PrismaModule, BeritaModule, PengumumanModule, AgendaPublicModule, GalleryModule, StrukturModule, PpdbPublicModule],
  controllers: [PublicController],
  providers: [PublicService],
})
export class PublicModule {}
