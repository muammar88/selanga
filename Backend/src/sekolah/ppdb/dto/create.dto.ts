import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PpdbAlurDto } from './alur.dto';
import { IsPpdbCalendarDate } from '../validators/is-ppdb-calendar-date.validator';

export class CreateDto {
  uuid?: string;

  @IsString({ message: '$property harus berupa teks' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  name!: string;

  @IsString({ message: '$property harus berupa teks' })
  @IsOptional()
  description?: string | null;

  @IsString({ message: '$property harus berupa teks' })
  @IsOptional()
  jadwal_note?: string | null;

  @IsString({ message: '$property harus berupa teks' })
  @IsOptional()
  whatsapp?: string | null;

  @IsNumber({}, { message: '$property harus berupa angka' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  tahun_ajaran_id!: number;

  @IsString({ message: '$property harus berupa teks' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  @IsPpdbCalendarDate()
  start_date!: string;

  @IsString({ message: '$property harus berupa teks' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  @IsPpdbCalendarDate()
  end_date!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PpdbAlurDto)
  @IsOptional()
  alur?: PpdbAlurDto[];
}
