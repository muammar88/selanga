import { IsIn, IsOptional, IsString, Length } from 'class-validator';

export class VerifyTwoFactorDto {
  @IsOptional()
  @IsString()
  @Length(6, 6)
  totp?: string;

  @IsOptional()
  @IsString()
  @Length(16, 80)
  recoveryCode?: string;
}

export class ReauthenticateTwoFactorDto {
  @IsString()
  password: string;

  @IsIn(['totp', 'recovery'])
  factorType: 'totp' | 'recovery';

  @IsString()
  code: string;
}

export class EnableTwoFactorDto {
  @IsString()
  setupId: string;

  @IsString()
  @Length(6, 6)
  totp: string;
}

export class SetupTwoFactorDto {
  @IsString()
  password: string;
}
