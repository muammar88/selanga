import { IsEnum, IsInt, IsNotEmpty, IsString, Matches } from 'class-validator';
import { DayEnum } from '../entities/subject-schedule-findAll.entity';

export class CreateJadwalMataPelajaranDto {
  @IsInt({ message: 'Mata pelajaran harus berupa angka' })
  @IsNotEmpty({ message: 'Mata pelajaran harus diisi' })
  subject_id: number;

  @IsInt({ message: 'Pegawai harus berupa angka' })
  @IsNotEmpty({ message: 'Pegawai harus diisi' })
  pegawai_id: number;

  @IsInt({ message: 'Kelas harus berupa angka' })
  @IsNotEmpty({ message: 'Kelas harus diisi' })
  kelas_id: number;

  @IsInt({ message: 'Ruangan harus berupa angka' })
  @IsNotEmpty({ message: 'Ruangan harus diisi' })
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
