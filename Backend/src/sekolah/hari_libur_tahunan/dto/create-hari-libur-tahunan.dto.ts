import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateHariLiburDto {
  @IsNotEmpty({ message: 'Tanggal libur tidak boleh kosong' })
  @IsNumber({}, { message: 'Tanggal libur tidak boleh berupa angka' })
  day: number;

  @IsNotEmpty({ message: 'Bulan libur tidak boleh kosong' })
  @IsNumber({}, { message: 'Bulan libur tidak boleh berupa angka' })
  month: number;

  @IsOptional()
  @IsString({ message: 'Deskripsi harus berupa string' })
  desc?: string;
}
