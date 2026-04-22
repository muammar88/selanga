import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';

export class CreateDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsOptional()
  nem?: string;

  @IsNumber()
  @IsNotEmpty()
  ppdb_id!: number;
}

