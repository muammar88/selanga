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

export class CreatePermitDto {
  // @IsNumber({}, { message: '$property harus berupa angka' })
  // @IsNotEmpty({ message: '$property tidak boleh kosong' })
  // @Validate(IsPegawaiExist)
  // pegawai_id!: number;

  @Type(() => Date)
  @IsDate({ message: '$property harus berupa tanggal' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  start_permit_date!: Date;

  @Type(() => Date)
  @IsDate({ message: '$property harus berupa tanggal' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  end_permit_date!: Date;

  @IsEnum($Enums.PermitType, {
    message: `$property harus bernilai salah satu dari: ${Object.values($Enums.PermitType).join(', ')}`,
  })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  type!: $Enums.PermitType;
}
