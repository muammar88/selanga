import { IsNotEmpty, IsNumber, IsString } from 'class-validator';

export class CreateDaftarKelasDto {
  @IsNotEmpty()
  @IsNumber()
  stream_id: number;

  @IsNotEmpty()
  @IsString()
  name: string;

}
