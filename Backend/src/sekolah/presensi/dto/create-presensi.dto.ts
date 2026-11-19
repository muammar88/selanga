import { IsNotEmpty, IsNumber, IsString, Matches } from 'class-validator';

export class CreatePresensiDto {
  @IsNumber({}, { message: '$property harus berupa angka' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  pegawai_id!: number;

  @IsString({ message: '$property harus berupa tanggal' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: '$property harus menggunakan format YYYY-MM-DD',
  })
  date_presensi!: string;

  @IsString({ message: '$property harus berupa waktu' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: 'format harus HH:mm',
  })
  check_in_time!: string;

  @IsString({ message: '$property harus berupa waktu' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: 'format harus HH:mm',
  })
  check_out_time!: string;
}
