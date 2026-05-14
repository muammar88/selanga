import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { UpdateSettingTelegramDto } from './dto/update-setting-telegram.dto';

@Injectable()
export class SettingTelegramService {
  constructor(private prisma: PrismaService) {}

  async getSetting(sekolah_id: number) {
    return await this.prisma.sekolah.findUnique({
      where: { id: sekolah_id },
      select: {
        telegram_bot_token: true,
        telegram_chat_id: true,
      },
    });
  }

  async updateSetting(sekolah_id: number, dto: UpdateSettingTelegramDto) {
    return await this.prisma.sekolah.update({
      where: { id: sekolah_id },
      data: {
        telegram_bot_token: dto.telegram_bot_token,
        telegram_chat_id: dto.telegram_chat_id,
      },
      select: {
        telegram_bot_token: true,
        telegram_chat_id: true,
      },
    });
  }
}
