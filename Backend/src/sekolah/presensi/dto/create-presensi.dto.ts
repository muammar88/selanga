import {
  IsNotEmpty,
  IsNumber,
  IsString,
  Validate,
  Matches,
} from 'class-validator';
import { IsPegawaiExist } from '../validators/is-pegawai-exist.validator';

export class CreatePresensiDto {
  @IsNumber({}, { message: '$property harus berupa angka' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  @Validate(IsPegawaiExist)
  pegawai_id!: number;

  @IsString({ message: '$property harus berupa tanggal' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  date_presensi!: string;

  @IsString({ message: '$property harus berupa waktu' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  @Matches(/^\d{2}:\d{2}$/, {
    message: 'format harus HH:mm',
  })
  check_in_time!: string;

  @IsString({ message: '$property harus berupa waktu' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  @Matches(/^\d{2}:\d{2}$/, {
    message: 'format harus HH:mm',
  })
  check_out_time!: string;

  sekolah_id!: number;
}
