import { $Enums } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateSiswaDto {
  @Type(() => Number)
  @IsNumber({}, { message: '$property harus berupa angka' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  parent_id!: number;

  @Type(() => Number)
  @IsNumber({}, { message: '$property harus berupa angka' })
  @IsOptional()
  kelas_id?: number;

  @IsString({ message: '$property harus berupa teks' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  name!: string;

  @IsString({ message: '$property harus berupa teks' })
  @IsOptional()
  nis?: string | null;

  @IsEnum($Enums.Gender, {
    message: `$property harus bernilai salah satu dari: ${Object.values($Enums.Gender).join(', ')}`,
  })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  gender!: $Enums.Gender;

  @IsString({ message: '$property harus berupa teks' })
  @IsOptional()
  birth_place?: string | null;

  @IsOptional()
  @Transform(({ value }) => (value === '' ? null : value))
  @IsDateString({ message: '$property harus berupa tanggal' })
  birth_date?: string | null;

  @Type(() => Number)
  @IsNumber({}, { message: '$property harus berupa angka' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  level!: number;

  @IsEnum($Enums.StatusSiswa, {
    message: `$property harus bernilai salah satu dari: ${Object.values($Enums.StatusSiswa).join(', ')}`,
  })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  status_siswa!: $Enums.StatusSiswa;

  @Type(() => Number)
  @IsNumber({}, { message: '$property harus berupa angka' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  tahun_ajaran_id!: number;

  @IsString({ message: '$property harus berupa teks' })
  @IsOptional()
  photo?: string | null;
}
