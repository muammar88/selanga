import { StatusBerita } from '@prisma/client';
import { Transform } from 'class-transformer';
import { IsArray, IsEnum, IsOptional, IsString } from 'class-validator';

export class CreateBeritaDto {
  @IsString()
  title: string;

  @IsString()
  content: string;

  @IsString()
  @IsOptional()
  excerpt?: string;

  @IsString()
  @IsOptional()
  thumbnail?: string;

  @IsString()
  @IsOptional()
  author?: string;

  @IsEnum(StatusBerita)
  @IsOptional()
  status?: StatusBerita;

  @Transform(({ value }) => {
    if (value === 'true' || value === true || value === 1 || value === '1')
      return true;
    if (value === 'false' || value === false || value === 0 || value === '0')
      return false;
    return value;
  })
  @IsOptional()
  is_unggulan?: boolean;

  @Transform(({ value }) => {
    if (typeof value === 'string') {
      try {
        return JSON.parse(value);
      } catch (e) {
        return value;
      }
    }
    return value;
  })
  @IsArray()
  @IsOptional()
  tags?: string[]; // Array of tag names or IDs

  @IsOptional()
  @Transform(({ value }) => (value ? new Date(value) : value))
  published_at?: Date;
}
