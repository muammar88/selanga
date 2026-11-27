import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { MediaUploadController } from './media-upload.controller';
import { MediaUploadService } from './media-upload.service';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [
    MulterModule.register({
      storage: memoryStorage(), // keep file in buffer, service handles disk write
      limits: {
        fileSize: 5 * 1024 * 1024, // 5MB
      },
    }),
    PrismaModule,
  ],
  controllers: [MediaUploadController],
  providers: [MediaUploadService],
  exports: [MediaUploadService],
})
export class MediaUploadModule {}
