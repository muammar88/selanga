import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { normalizeJenisAbsensiUmumName } from '../jenis-absensi-umum.normalization';

export class FindJenisAbsensiUmumQueryDto {
  @IsOptional()
  @Transform(({ value }) => normalizeJenisAbsensiUmumName(value))
  @IsString({ message: 'Pencarian harus berupa teks.' })
  @MaxLength(100, {
    message: 'Kata kunci pencarian tidak boleh lebih dari 100 karakter.',
  })
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Halaman harus berupa bilangan bulat.' })
  @Min(1, { message: 'Halaman minimal 1.' })
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Limit harus berupa bilangan bulat.' })
  @Min(1, { message: 'Limit minimal 1.' })
  @Max(100, { message: 'Limit maksimal 100.' })
  limit: number = 10;

  @IsOptional()
  @Transform(({ value }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean({ message: 'Status aktif harus berupa true atau false.' })
  is_active?: boolean;
}
