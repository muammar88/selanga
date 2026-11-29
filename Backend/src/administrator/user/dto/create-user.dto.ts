import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateUserDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  fullname: string;

  @Transform(trim)
  @IsString()
  @MinLength(3)
  @MaxLength(80)
  username: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  groupId: number;

  @IsString()
  @MinLength(12)
  @MaxLength(72)
  password: string;
}
