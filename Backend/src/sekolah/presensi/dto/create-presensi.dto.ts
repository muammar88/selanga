import { $Enums } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsString,
  Validate,
  IsDate,
} from 'class-validator';

// import { IsPegawaiExist } from '../validators/is-pegawai-exist.validator';

export class CreatePresensiDto {
  @IsNumber({}, { message: '$property harus berupa angka' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  // @Validate(IsPegawaiExist)
  pegawai_id!: number;

  @Type(() => Date)
  @IsDate({ message: '$property harus berupa tanggal' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  date_presensi!: Date;

  @Type(() => Date)
  @IsDate({ message: '$property harus berupa waktu' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  check_in_time!: Date;

  @Type(() => Date)
  @IsDate({ message: '$property harus berupa waktu' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  check_out_time!: Date;
}
