import { IsDateString, IsEnum, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { StatusPresensiSiswa } from '@prisma/client';

export class CreateAbsensiSiswaDto {
  @IsInt()
  @IsNotEmpty()
  siswa_id: number;

  @IsInt()
  @IsNotEmpty()
  subject_schedule_id: number;

  @IsDateString()
  @IsNotEmpty()
  presensi_date: string;

  @IsEnum(StatusPresensiSiswa)
  @IsNotEmpty()
  status: StatusPresensiSiswa;

  @IsString()
  @IsOptional()
  note?: string;
}
