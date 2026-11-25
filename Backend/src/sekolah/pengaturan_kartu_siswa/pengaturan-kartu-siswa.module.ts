import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { PrismaModule } from 'src/prisma/prisma.module';
import { PengaturanKartuSiswaController } from './pengaturan-kartu-siswa.controller';
import { PengaturanKartuSiswaService } from './pengaturan-kartu-siswa.service';

@Module({
  imports: [
    PrismaModule,
    MulterModule.register({
      storage: memoryStorage(),
      limits: {
        fileSize: 2 * 1024 * 1024,
      },
    }),
  ],
  controllers: [PengaturanKartuSiswaController],
  providers: [PengaturanKartuSiswaService],
})
export class PengaturanKartuSiswaModule {}
