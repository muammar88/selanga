import { IsInt, IsNotEmpty, IsString } from 'class-validator';

export class CheckStatusDto {
  @IsInt()
  @IsNotEmpty()
  sekolah_id: number;

  @IsInt()
  @IsNotEmpty()
  ppdb_id: number;

  @IsString()
  @IsNotEmpty()
  nem: string;
}
