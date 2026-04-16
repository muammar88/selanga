import { IsNotEmpty, IsString, IsOptional } from 'class-validator';

export class CreateGrupDto {
  @IsString({ message: '$property harus berupa teks' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  name!: string;

  @IsOptional()
  access?: any;
}
