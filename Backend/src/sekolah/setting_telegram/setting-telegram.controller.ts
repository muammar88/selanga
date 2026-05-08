import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { JwtSekolahAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentSekolah } from '../common/decorators/current-sekolah.decorator';
import { UpdateSettingTelegramDto } from './dto/update-setting-telegram.dto';
import { SettingTelegramService } from './setting-telegram.service';

@Controller('sekolah/:sekolah_uuid/setting-telegram')
@UseGuards(JwtSekolahAuthGuard)
export class SettingTelegramController {
  constructor(private readonly settingTelegramService: SettingTelegramService) {}

  @Get()
  async get(@CurrentSekolah('sekolah_id') sekolah_id: number) {
    const result = await this.settingTelegramService.getSetting(sekolah_id);
    return { data: result };
  }

  @Put()
  async update(
    @CurrentSekolah('sekolah_id') sekolah_id: number,
    @Body() updateDto: UpdateSettingTelegramDto,
  ) {
    const result = await this.settingTelegramService.updateSetting(sekolah_id, updateDto);
    return { data: result };
  }
}
