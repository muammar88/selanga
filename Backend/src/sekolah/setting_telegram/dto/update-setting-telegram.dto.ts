import { IsOptional, IsString } from 'class-validator';

export class UpdateSettingTelegramDto {
  @IsOptional()
  @IsString()
  telegram_bot_token?: string;

  @IsOptional()
  @IsString()
  telegram_chat_id?: string;
}
