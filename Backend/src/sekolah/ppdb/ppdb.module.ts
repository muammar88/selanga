import { Module, forwardRef } from '@nestjs/common';
import { PpdbService } from './ppdb.service';
import { PpdbController } from './ppdb.controller';
import { PpdbPublicController } from './ppdb-public.controller';
import { PpdbFaqController } from './faq/faq.controller';
import { PpdbFaqService } from './faq/faq.service';
import { PrismaModule } from 'src/prisma/prisma.module';
import { SekolahModule } from '../sekolah.module';
import { PpdbPublicModule } from 'src/public/ppdb/ppdb.module';

@Module({
  imports: [
    PrismaModule,
    PpdbPublicModule,
    forwardRef(() => SekolahModule), // 🔥 pakai ini juga
  ],
  controllers: [PpdbFaqController, PpdbController, PpdbPublicController],
  providers: [PpdbService, PpdbFaqService],
})
export class PpdbModule {}
