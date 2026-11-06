import { IsEmail, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';

export class RegisterPpdbDto {
  @Type(() => Number)
  @IsInt()
  @IsNotEmpty()
  ppdb_id: number;

  @Type(() => Number)
  @IsInt()
  @IsOptional()
  ppdb_jalur_id?: number;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  nem: string;

  @IsString()
  @IsNotEmpty()
  nisn: string;

  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsOptional()
  data?: string; // JSON stringified data to handle dynamic fields like address, phone, etc.
}
