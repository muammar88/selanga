import { IsOptional, IsString, IsInt } from 'class-validator';
import { Type } from 'class-transformer';

export class FilterLaporanPresensiDto {
  @IsOptional()
  @IsString()
  date_start?: string;

  @IsOptional()
  @IsString()
  date_end?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  pegawai_id?: number;
}
