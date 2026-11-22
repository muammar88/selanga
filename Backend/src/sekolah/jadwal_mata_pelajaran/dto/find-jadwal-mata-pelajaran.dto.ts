import { Day } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class FindJadwalMataPelajaranDto {
  @IsOptional()
  @IsString({ message: 'Pencarian harus berupa teks' })
  @MaxLength(100, { message: 'Pencarian maksimal 100 karakter' })
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Tahun ajaran harus berupa bilangan bulat' })
  @Min(1, { message: 'Tahun ajaran tidak valid' })
  tahun_ajaran_id?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Kelas harus berupa bilangan bulat' })
  @Min(1, { message: 'Kelas tidak valid' })
  kelas_id?: number;

  @IsOptional()
  @IsEnum(Day, { message: 'Hari tidak valid' })
  day?: Day;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Pegawai harus berupa bilangan bulat' })
  @Min(1, { message: 'Pegawai tidak valid' })
  pegawai_id?: number;

  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true' || value === true) return true;
    if (value === 'false' || value === false) return false;
    return value;
  })
  @IsBoolean({ message: 'Filter jadwal legacy harus berupa boolean' })
  belum_tahun_ajaran?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Halaman harus berupa bilangan bulat' })
  @Min(1, { message: 'Halaman minimal 1' })
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'Limit harus berupa bilangan bulat' })
  @Min(1, { message: 'Limit minimal 1' })
  @Max(100, { message: 'Limit maksimal 100' })
  limit: number = 10;
}
