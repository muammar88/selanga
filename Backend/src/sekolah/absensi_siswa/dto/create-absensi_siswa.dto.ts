import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Min,
} from 'class-validator';
import { StatusPresensiSiswa } from '@prisma/client';

export class CreateAbsensiSiswaDto {
  @IsInt()
  @IsNotEmpty()
  @Min(1)
  siswa_id: number;

  @IsInt()
  @IsNotEmpty()
  @Min(1)
  subject_schedule_id: number;

  @IsDateString()
  @IsNotEmpty()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'Tanggal presensi harus menggunakan format YYYY-MM-DD',
  })
  presensi_date: string;

  @IsEnum(StatusPresensiSiswa)
  @IsNotEmpty()
  status: StatusPresensiSiswa;

  @IsString()
  @IsOptional()
  note?: string;
}
