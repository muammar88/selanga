import { $Enums } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  Validate,
  IsDate,
} from 'class-validator';

import { IsPermitDateRangeValid } from '../validators/is-permit-date-range-valid.validator';

export class CreatePermitDto {
  @IsNumber({}, { message: '$property harus berupa angka' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  pegawai_id!: number;

  @Type(() => Date)
  @IsDate({ message: '$property harus berupa tanggal' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  @Validate(IsPermitDateRangeValid)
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
