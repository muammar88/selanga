import { IsNotEmpty, IsNumber, IsOptional } from 'class-validator';

export class CreatePenggunaDto {
  @IsNumber({}, { message: '$property harus berupa angka' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  pegawai_id!: number;

  @IsNumber({}, { message: '$property harus berupa angka' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  group_id!: number;

  @IsOptional()
  access?: any;
}
