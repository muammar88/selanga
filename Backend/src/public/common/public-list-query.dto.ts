import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class PublicListQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 10;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(140)
  search?: string;
}

export class PublicAgendaQueryDto extends PublicListQueryDto {
  @IsOptional()
  @IsIn(['mendatang', 'berlangsung', 'selesai'])
  filter?: 'mendatang' | 'berlangsung' | 'selesai';
}

export class PublicBeritaQueryDto extends PublicListQueryDto {
  limit = 6;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(140)
  tag?: string;

  @IsOptional()
  @IsIn(['terbaru', 'terpopuler'])
  sort?: 'terbaru' | 'terpopuler';
}
