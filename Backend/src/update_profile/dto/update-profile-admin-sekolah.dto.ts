import { IsOptional, IsString } from 'class-validator';

export class UpdateProfileSekolahDto {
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
