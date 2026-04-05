import { IsNotEmpty, IsString } from 'class-validator';

export class CreateDaftarRuanganDto {
  @IsString({ message: '$property harus berupa teks' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  name!: string;
}
