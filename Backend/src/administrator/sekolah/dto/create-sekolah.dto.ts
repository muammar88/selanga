import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export class SchoolBrokerAssignmentDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  brokerId: number;

  @IsString()
  @Matches(/^(?!0+$)\d{1,18}$/, {
    message: 'Fee harus berupa digit rupiah bulat maksimal 18 digit',
  })
  feeAmount: string;
}

const parseBrokerAssignments = ({ value }: { value: unknown }) => {
  if (value === undefined || value === null || value === '') return undefined;
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};

export class CreateSekolahDto {
  @IsNumber()
  @IsNotEmpty()
  site_id: number;

  @IsString()
  @IsOptional()
  name: string | null;

  @IsString()
  @IsOptional()
  tagline: string | null;

  @IsString()
  @IsOptional()
  logo: string | null;

  @IsString()
  @IsOptional()
  alamat: string | null;

  @IsString()
  @IsNotEmpty()
  username: string;

  @IsString()
  @IsNotEmpty()
  password: string;

  @IsString()
  @IsOptional()
  theme_path: string | null;

  @IsNotEmpty()
  waktu_berlangganan: number;

  @IsOptional()
  @Transform(parseBrokerAssignments)
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => SchoolBrokerAssignmentDto)
  brokers?: SchoolBrokerAssignmentDto[];
}
