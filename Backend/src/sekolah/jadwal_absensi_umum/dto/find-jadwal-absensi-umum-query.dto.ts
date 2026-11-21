import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { normalizeJadwalAbsensiUmumName } from '../jadwal-absensi-umum.normalization';
import { transformStrictIntegerInput } from './strict-integer.transform';

export class FindJadwalAbsensiUmumQueryDto {
  @IsOptional()
  @Transform(({ value }) => normalizeJadwalAbsensiUmumName(value))
  @IsString({ message: 'Pencarian harus berupa teks.' })
  @MaxLength(100, {
    message: 'Kata kunci pencarian tidak boleh lebih dari 100 karakter.',
  })
  search?: string;

  @IsOptional()
  @Transform(({ value }) => transformStrictIntegerInput(value))
  @IsInt({ message: 'Halaman harus berupa bilangan bulat.' })
  @Min(1, { message: 'Halaman minimal 1.' })
  page: number = 1;

  @IsOptional()
  @Transform(({ value }) => transformStrictIntegerInput(value))
  @IsInt({ message: 'Limit harus berupa bilangan bulat.' })
  @Min(1, { message: 'Limit minimal 1.' })
  @Max(100, { message: 'Limit maksimal 100.' })
  limit: number = 10;

  @IsOptional()
  @Transform(({ value }) => transformStrictIntegerInput(value))
  @IsInt({ message: 'Hari harus berupa bilangan bulat.' })
  @Min(1, { message: 'Hari harus berada pada rentang 1 sampai 7.' })
  @Max(7, { message: 'Hari harus berada pada rentang 1 sampai 7.' })
  day_of_week?: number;

  @IsOptional()
  @Transform(({ value }) => transformStrictIntegerInput(value))
  @IsInt({ message: 'Jenis absensi umum harus berupa ID bilangan bulat.' })
  @Min(1, { message: 'Jenis absensi umum harus berupa ID positif.' })
  jenis_absensi_umum_id?: number;

  @IsOptional()
  @Transform(({ value }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean({ message: 'Status aktif harus berupa true atau false.' })
  is_active?: boolean;
}
