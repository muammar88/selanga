import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsBoolean,
  IsInt,
  IsArray,
  IsString,
  Length,
  Matches,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';
import { normalizeJadwalAbsensiUmumName } from '../jadwal-absensi-umum.normalization';
import {
  IsJadwalTimeRange,
  IsJadwalTolerance,
} from '../validators/jadwal-time.validators';
import { transformStrictIntegerInput } from './strict-integer.transform';

const TIME_MESSAGE =
  'Jam harus berformat HH:mm dengan rentang 00:00 sampai 23:59.';

export class CreateJadwalAbsensiUmumDto {
  @Transform(({ value }) => transformStrictIntegerInput(value))
  @IsInt({ message: 'Jenis absensi umum harus berupa ID bilangan bulat.' })
  @Min(1, { message: 'Jenis absensi umum harus berupa ID positif.' })
  jenis_absensi_umum_id: number;

  @IsArray({ message: 'Hari harus berupa array.' })
  @ArrayMinSize(1, { message: 'Pilih minimal satu hari.' })
  @ArrayMaxSize(7, { message: 'Hari maksimal berisi tujuh pilihan.' })
  @ArrayUnique({ message: 'Hari tidak boleh berulang.' })
  @IsInt({ each: true, message: 'Setiap hari harus berupa bilangan bulat.' })
  @Min(1, {
    each: true,
    message: 'Hari harus berada pada rentang 1 sampai 7.',
  })
  @Max(7, {
    each: true,
    message: 'Hari harus berada pada rentang 1 sampai 7.',
  })
  days_of_week: number[];

  @Transform(({ value }) => normalizeJadwalAbsensiUmumName(value))
  @IsString({ message: 'Nama sesi harus berupa teks.' })
  @Length(1, 100, {
    message: 'Nama sesi harus terdiri dari 1 sampai 100 karakter.',
  })
  name: string;

  @IsString({ message: 'Jam mulai harus berupa teks.' })
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: TIME_MESSAGE })
  start_time: string;

  @ValidateIf((_object, value) => value !== undefined)
  @Transform(({ value }) => transformStrictIntegerInput(value))
  @IsInt({ message: 'Toleransi harus berupa bilangan bulat.' })
  @Min(0, { message: 'Toleransi minimal 0 menit.' })
  @IsJadwalTolerance()
  tolerance_minutes?: number;

  @IsString({ message: 'Jam selesai harus berupa teks.' })
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: TIME_MESSAGE })
  @IsJadwalTimeRange()
  end_time: string;

  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean({ message: 'Status aktif harus berupa boolean.' })
  is_active?: boolean;
}
