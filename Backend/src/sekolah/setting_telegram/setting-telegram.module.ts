import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { SettingTelegramController } from './setting-telegram.controller';
import { SettingTelegramService } from './setting-telegram.service';

@Module({
  imports: [PrismaModule],
  controllers: [SettingTelegramController],
  providers: [SettingTelegramService],
  exports: [SettingTelegramService],
})
export class SettingTelegramModule {}
