import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateJalurPpdbDto {
  @IsString({ message: 'name harus berupa teks' })
  @IsNotEmpty({ message: 'name tidak boleh kosong' })
  name!: string;

  @IsString({ message: 'tag harus berupa teks' })
  @IsOptional()
  tag?: string | null;

  @IsString({ message: 'tag_type harus berupa teks' })
  @IsOptional()
  tag_type?: string | null;

  @IsString({ message: 'icon harus berupa teks' })
  @IsOptional()
  icon?: string | null;

  @IsString({ message: 'description harus berupa teks' })
  @IsOptional()
  description?: string | null;

  @IsInt({ message: 'kuota harus berupa bilangan bulat' })
  @Min(0, { message: 'kuota tidak boleh negatif' })
  @IsOptional()
  kuota?: number | null;

  @IsString({ message: 'persen harus berupa teks' })
  @IsOptional()
  persen?: string | null;

  @IsBoolean({ message: 'featured harus berupa boolean' })
  @IsOptional()
  featured?: boolean;
}
