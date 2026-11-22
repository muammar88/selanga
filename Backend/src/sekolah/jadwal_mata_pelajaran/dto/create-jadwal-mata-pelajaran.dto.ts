import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsString,
  Matches,
  Min,
} from 'class-validator';
import { DayEnum } from '../entities/subject-schedule-findAll.entity';

export class CreateJadwalMataPelajaranDto {
  @IsInt({ message: 'Mata pelajaran harus berupa angka' })
  @IsNotEmpty({ message: 'Mata pelajaran harus diisi' })
  @Min(1, { message: 'Mata pelajaran tidak valid' })
  subject_id: number;

  @IsInt({ message: 'Pegawai harus berupa angka' })
  @IsNotEmpty({ message: 'Pegawai harus diisi' })
  @Min(1, { message: 'Pegawai tidak valid' })
  pegawai_id: number;

  @IsInt({ message: 'Tahun ajaran harus berupa angka' })
  @IsNotEmpty({ message: 'Tahun ajaran harus diisi' })
  @Min(1, { message: 'Tahun ajaran tidak valid' })
  tahun_ajaran_id: number;

  @IsInt({ message: 'Kelas harus berupa angka' })
  @IsNotEmpty({ message: 'Kelas harus diisi' })
  @Min(1, { message: 'Kelas tidak valid' })
  kelas_id: number;

  @IsInt({ message: 'Ruangan harus berupa angka' })
  @IsNotEmpty({ message: 'Ruangan harus diisi' })
  @Min(1, { message: 'Ruangan tidak valid' })
  room_id: number;

  @IsEnum(DayEnum, { message: 'Hari tidak valid' })
  @IsNotEmpty({ message: 'Hari harus diisi' })
  day: DayEnum;

  @IsString({ message: 'Waktu mulai harus berupa string' })
  @IsNotEmpty({ message: 'Waktu mulai harus diisi' })
  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, {
    message: 'Format waktu mulai tidak valid (HH:mm)',
  })
  start_time: string;

  @IsString({ message: 'Waktu selesai harus berupa string' })
  @IsNotEmpty({ message: 'Waktu selesai harus diisi' })
  @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, {
    message: 'Format waktu selesai tidak valid (HH:mm)',
  })
  end_time: string;
}
