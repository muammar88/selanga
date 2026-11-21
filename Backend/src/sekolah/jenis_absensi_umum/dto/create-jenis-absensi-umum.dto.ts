import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsString,
  Length,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import {
  normalizeJenisAbsensiUmumDescription,
  normalizeJenisAbsensiUmumName,
} from '../jenis-absensi-umum.normalization';

export class CreateJenisAbsensiUmumDto {
  @Transform(({ value }) => normalizeJenisAbsensiUmumName(value))
  @IsString({ message: 'Nama jenis absensi umum harus berupa teks.' })
  @Length(1, 100, {
    message:
      'Nama jenis absensi umum harus terdiri dari 1 sampai 100 karakter.',
  })
  name: string;

  @Transform(({ value }) => normalizeJenisAbsensiUmumDescription(value))
  @ValidateIf((_object, value) => value !== undefined && value !== null)
  @IsString({ message: 'Deskripsi harus berupa teks atau null.' })
  @MaxLength(1000, {
    message: 'Deskripsi tidak boleh lebih dari 1000 karakter.',
  })
  description?: string | null;

  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean({ message: 'Status aktif harus berupa boolean.' })
  is_active?: boolean;
}
