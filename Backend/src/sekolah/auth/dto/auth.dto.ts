import { IsNotEmpty, IsString, IsIn } from 'class-validator';

export class AuthDto {
  @IsString()
  @IsNotEmpty({ message: 'Role tidak boleh kosong' })
  @IsIn(['pegawai', 'admin'], {
    message: 'Role harus bernilai pegawai atau admin',
  })
  role: string;

  @IsString()
  @IsNotEmpty({ message: 'Username tidak boleh kosong' })
  username: string;

  @IsString()
  @IsNotEmpty({ message: 'Password tidak boleh kosong' })
  password: string;
}
