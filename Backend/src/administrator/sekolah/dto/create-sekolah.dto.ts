import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateSekolahDto {
  @IsString()
  @IsOptional()
  name: string | null;

  @IsString()
  @IsOptional()
  logo: string | null;

  @IsString()
  @IsOptional()
  alamat: string | null;

  @IsString()
  @IsNotEmpty()
  username: string;

  @IsString()
  @IsNotEmpty()
  password: string;

  @IsString()
  @IsOptional()
  theme_path: string | null;

  @IsNotEmpty()
  waktu_berlangganan: number;
}
