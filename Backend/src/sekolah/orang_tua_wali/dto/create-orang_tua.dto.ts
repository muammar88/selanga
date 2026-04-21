import { IsNotEmpty, IsString, IsOptional, IsEnum } from 'class-validator';
import { Gender } from '@prisma/client';

export class CreateOrangTuaDto {
  @IsString({ message: '$property harus berupa teks' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  name!: string;

  @IsString({ message: '$property harus berupa teks' })
  @IsOptional()
  telegram?: string;

  @IsEnum(Gender, { message: '$property harus berupa Laki-laki atau Perempuan' })
  @IsNotEmpty({ message: '$property tidak boleh kosong' })
  gender!: Gender;
}
