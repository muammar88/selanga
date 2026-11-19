import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsString,
  Matches,
  Min,
} from 'class-validator';

export class CreateWaktuKerjaDto {
  @IsNumber({}, { message: '$property harus berupa angka' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  work_day_id!: number;

  @IsString({ message: '$property harus berupa teks' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: '$property harus menggunakan format HH:mm',
  })
  start_check_in!: string;

  @IsString({ message: '$property harus berupa teks' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: '$property harus menggunakan format HH:mm',
  })
  end_check_in!: string;

  @IsString({ message: '$property harus berupa teks' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: '$property harus menggunakan format HH:mm',
  })
  start_check_out!: string;

  @IsString({ message: '$property harus berupa teks' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: '$property harus menggunakan format HH:mm',
  })
  end_check_out!: string;

  @IsString({ message: '$property harus berupa teks' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: '$property harus menggunakan format HH:mm',
  })
  scheduled_start_time!: string;

  @Type(() => Number)
  @IsInt({ message: '$property harus berupa bilangan bulat' })
  @Min(0, { message: '$property tidak boleh negatif' })
  late_tolerance_minutes!: number;
}
