import { IsEnum, IsISO8601, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { StatusPengumuman } from '@prisma/client';

export class CreatePengumumanDto {
  @IsOptional()
  @IsString()
  icon?: string;

  @IsString()
  @MinLength(3)
  @MaxLength(255)
  title: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsString()
  content?: string;

  @IsOptional()
  @IsString()
  date_label?: string;

  @IsOptional()
  @IsEnum(StatusPengumuman)
  status?: StatusPengumuman;

  @IsOptional()
  @IsISO8601()
  expiry_at?: string;
}
