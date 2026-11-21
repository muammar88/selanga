import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { PrismaModule } from 'src/prisma/prisma.module';
import { PengaturanUmumController } from './pengaturan-umum.controller';
import { PengaturanUmumService } from './pengaturan-umum.service';

@Module({
  imports: [
    ConfigModule,
    PrismaModule,
    MulterModule.register({
      storage: memoryStorage(),
      limits: {
        fileSize: 1024 * 1024 * 2, // 2MB limit per file
      },
    }),
  ],
  controllers: [PengaturanUmumController],
  providers: [PengaturanUmumService],
  exports: [PengaturanUmumService],
})
export class PengaturanUmumModule {}
