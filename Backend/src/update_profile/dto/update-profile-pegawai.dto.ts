import { IsNumber, IsOptional, IsString } from 'class-validator';

export class UpdateProfilePegawaiDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  nip?: string;

  @IsNumber()
  @IsOptional()
  jabatan_id?: number;

  @IsString()
  @IsOptional()
  username?: string;

  @IsString()
  @IsOptional()
  password?: string;

  @IsString()
  @IsOptional()
  confirmPassword?: string;
}
