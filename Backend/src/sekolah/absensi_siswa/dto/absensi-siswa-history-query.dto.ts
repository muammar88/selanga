import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';

export const ABSENSI_SISWA_HISTORY_CATEGORIES = [
  'mata_pelajaran',
  'umum',
] as const;

export type AbsensiSiswaHistoryCategory =
  (typeof ABSENSI_SISWA_HISTORY_CATEGORIES)[number];

export class AbsensiSiswaHistoryQueryDto {
  @ApiPropertyOptional({
    enum: ABSENSI_SISWA_HISTORY_CATEGORIES,
    default: 'mata_pelajaran',
  })
  @IsOptional()
  @IsIn(ABSENSI_SISWA_HISTORY_CATEGORIES)
  category: AbsensiSiswaHistoryCategory = 'mata_pelajaran';

  @ApiPropertyOptional({ example: 'Cari nama siswa' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ example: '2026-11' })
  @IsOptional()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, {
    message: 'Bulan harus menggunakan format YYYY-MM',
  })
  month?: string;

  @ApiPropertyOptional({
    description:
      'Filter tahun ajaran. Bila kosong, semua tahun dan jadwal legacy ditampilkan.',
    example: 4,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'tahun_ajaran_id harus berupa bilangan bulat' })
  @Min(1, { message: 'tahun_ajaran_id tidak valid' })
  tahun_ajaran_id?: number;

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Page harus berupa bilangan bulat' })
  @Min(1, { message: 'Page minimal 1' })
  page: number = 1;

  @ApiPropertyOptional({ default: 10, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Limit harus berupa bilangan bulat' })
  @Min(1, { message: 'Limit minimal 1' })
  @Max(100, { message: 'Limit maksimal 100' })
  limit: number = 10;
}
