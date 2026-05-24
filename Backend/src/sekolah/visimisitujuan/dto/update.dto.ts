import { IsArray, IsOptional, IsString } from 'class-validator';

export class UpdateVisiMisiTujuanDto {
  @IsString({ message: 'Visi harus berupa teks' })
  @IsOptional()
  visi?: string;

  @IsArray()
  @IsString({ each: true, message: 'Setiap misi harus berupa teks' })
  @IsOptional()
  misi?: string[];

  @IsArray()
  @IsString({ each: true, message: 'Setiap tujuan harus berupa teks' })
  @IsOptional()
  tujuan?: string[];
}
