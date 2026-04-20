import { Module, forwardRef } from '@nestjs/common';
import { PpdbService } from './ppdb.service';
import { PpdbController } from './ppdb.controller';
import { PrismaModule } from 'src/prisma/prisma.module';
import { SekolahModule } from '../sekolah.module';

@Module({
  imports: [
    PrismaModule,
    forwardRef(() => SekolahModule), // 🔥 pakai ini juga
  ],
  controllers: [PpdbController],
  providers: [PpdbService],
})
export class PpdbModule {}
