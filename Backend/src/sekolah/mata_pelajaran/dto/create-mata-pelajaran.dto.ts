import { IsNotEmpty, IsString } from 'class-validator';

export class CreateMataPelajaranDto {
  @IsString()
  @IsNotEmpty({ message: 'Nama mata pelajaran harus diisi' })
  name: string;
}
