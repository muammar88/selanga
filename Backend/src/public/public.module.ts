import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { BeritaModule } from './berita/berita.module';
import { PublicController } from './public.controller';
import { PublicService } from './public.service';

@Module({
  imports: [PrismaModule, BeritaModule],
  controllers: [PublicController],
  providers: [PublicService],
})
export class PublicModule {}
