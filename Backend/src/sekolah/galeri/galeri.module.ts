import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { PrismaModule } from 'src/prisma/prisma.module';
import { GaleriController } from './galeri.controller';
import { GaleriService } from './galeri.service';

@Module({
  imports: [
    PrismaModule,
    MulterModule.register({
      storage: memoryStorage(),
      limits: {
        fileSize: 1024 * 1024 * 2, // 2MB limit per file
      },
    }),
  ],
  controllers: [GaleriController],
  providers: [GaleriService],
})
export class GaleriModule {}
