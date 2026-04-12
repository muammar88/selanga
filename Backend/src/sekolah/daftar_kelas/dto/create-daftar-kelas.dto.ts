import { IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class CreateDaftarKelasDto {
  @IsNotEmpty()
  @IsNumber()
  stream_id: number;

  @IsNotEmpty()
  @IsNumber()
  level: number;

  @IsNotEmpty()
  @IsString()
  name: string;

}
