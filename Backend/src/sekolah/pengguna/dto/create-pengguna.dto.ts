import { IsInt, IsNotEmpty, IsOptional } from 'class-validator';

export class CreatePenggunaDto {
  @IsInt({ message: '$property harus berupa angka bulat' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  pegawai_id!: number;

  @IsInt({ message: '$property harus berupa angka bulat' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  group_id!: number;

  @IsOptional()
  access?: any;
}
