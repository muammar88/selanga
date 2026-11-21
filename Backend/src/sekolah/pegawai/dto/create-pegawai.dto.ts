import { $Enums } from '@prisma/client';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreatePegawaiDto {
  @IsString({ message: '$property harus berupa teks' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  name!: string;

  @IsString({ message: '$property harus berupa teks' })
  @IsOptional()
  nip?: string | null;

  @IsNumber({}, { message: '$property harus berupa angka' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  @Type(() => Number)
  jabatan_id!: number;

  @IsEnum($Enums.Gender, {
    message: `$property harus bernilai salah satu dari: ${Object.values($Enums.Gender).join(', ')}`,
  })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  gender: $Enums.Gender;

  @IsEnum($Enums.StatusPegawai, {
    message: `$property harus bernilai salah satu dari: ${Object.values($Enums.StatusPegawai).join(', ')}`,
  })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  status_pegawai: $Enums.StatusPegawai;

  @IsEnum($Enums.StatusAktif, {
    message: `$property harus bernilai salah satu dari: ${Object.values($Enums.StatusAktif).join(', ')}`,
  })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  status_aktif: $Enums.StatusAktif;

  @IsString({ message: '$property harus berupa teks' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  username: string;

  @IsString({ message: '$property harus berupa teks' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  password: string;

  @IsBoolean({ message: '$property harus berupa boolean' })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === true || value === 'true') return true;
    if (value === false || value === 'false' || value === undefined) {
      return false;
    }
    return value;
  })
  remove_photo?: boolean;
}
