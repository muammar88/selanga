import { Type } from 'class-transformer';
import {
  IsInt,
  IsNumber,
  IsString,
  Matches,
  Min,
  ValidateIf,
} from 'class-validator';

const hasValue = (_object: unknown, value: unknown) => value !== undefined;

export class UpdateWaktuKerjaDto {
  @ValidateIf(hasValue)
  @IsNumber({}, { message: '$property harus berupa angka' })
  work_day_id?: number;

  @ValidateIf(hasValue)
  @IsString({ message: '$property harus berupa teks' })
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: '$property harus menggunakan format HH:mm',
  })
  start_check_in?: string;

  @ValidateIf(hasValue)
  @IsString({ message: '$property harus berupa teks' })
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: '$property harus menggunakan format HH:mm',
  })
  end_check_in?: string;

  @ValidateIf(hasValue)
  @IsString({ message: '$property harus berupa teks' })
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: '$property harus menggunakan format HH:mm',
  })
  start_check_out?: string;

  @ValidateIf(hasValue)
  @IsString({ message: '$property harus berupa teks' })
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: '$property harus menggunakan format HH:mm',
  })
  end_check_out?: string;

  @ValidateIf(hasValue)
  @IsString({ message: '$property harus berupa teks' })
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: '$property harus menggunakan format HH:mm',
  })
  scheduled_start_time?: string;

  @Type(() => Number)
  @ValidateIf(hasValue)
  @IsInt({ message: '$property harus berupa bilangan bulat' })
  @Min(0, { message: '$property tidak boleh negatif' })
  late_tolerance_minutes?: number;
}
