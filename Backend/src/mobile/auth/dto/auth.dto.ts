import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';

export class AuthDto {
  @ApiProperty({ example: 'halim', description: 'Username for Login' })
  @IsNotEmpty({ message: 'Username tidak boleh kosong' })
  @IsString({ message: 'Username harus berupa string' })
  username!: string;

  @ApiProperty({
    example: 'halim123',
    description: 'Password for Login',
    minLength: 6,
  })
  @IsNotEmpty({ message: 'Password tidak boleh kosong' })
  @IsString({ message: 'Password harus berupa string' })
  @MinLength(6, { message: 'Password minimal 6 karakter' })
  password!: string;
}

export class RefreshTokenDto {
  @ApiProperty({ description: 'Refresh token milik sesi mobile' })
  @IsNotEmpty({ message: 'Refresh token wajib diisi' })
  @IsString({ message: 'Refresh token harus berupa string' })
  refresh_token!: string;
}

export class LogoutDto extends RefreshTokenDto {}
