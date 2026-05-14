import { Module, forwardRef } from '@nestjs/common';
import { PpdbService } from './ppdb.service';
import { PpdbController } from './ppdb.controller';
import { PpdbPublicController } from './ppdb-public.controller';
import { PrismaModule } from 'src/prisma/prisma.module';
import { SekolahModule } from '../sekolah.module';

@Module({
  imports: [
    PrismaModule,
    forwardRef(() => SekolahModule), // 🔥 pakai ini juga
  ],
  controllers: [PpdbController, PpdbPublicController],
  providers: [PpdbService],
})
export class PpdbModule {}
