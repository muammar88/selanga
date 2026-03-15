import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { PrismaModule } from 'src/prisma/prisma.module';
import { memoryStorage } from 'multer';
import { SekolahController } from './sekolah.controller';
import { SekolahService } from './sekolah.service';

@Module({
  imports: [PrismaModule, MulterModule.register({ storage: memoryStorage() })],
  controllers: [SekolahController],
  providers: [SekolahService],
})
export class SekolahModule {}
