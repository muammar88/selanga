import { PartialType } from '@nestjs/mapped-types';
import { CreateGaleriDto } from './create.dto';
import { IsOptional, IsArray, IsString } from 'class-validator';

export class UpdateGaleriDto extends PartialType(CreateGaleriDto) {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  deleted_photo_ids?: string[] | string; // ID foto-foto yang ingin dihapus
}
