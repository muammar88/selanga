import { IsNotEmpty, IsString } from 'class-validator';

export class LoginPegawaiDto {
  @IsNotEmpty()
  @IsString()
  username: string;

  @IsNotEmpty()
  @IsString()
  password: string;
}
