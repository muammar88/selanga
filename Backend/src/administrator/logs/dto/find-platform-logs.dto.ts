import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { AuditOutcome } from '@prisma/client';

const trimOptional = ({ value }: { value: unknown }) =>
  typeof value === 'string' && value.trim() ? value.trim() : undefined;

export class FindPlatformLogsDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  @Transform(trimOptional)
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  sekolahId?: number;

  @IsOptional()
  @IsISO8601()
  from?: string;

  @IsOptional()
  @IsISO8601()
  until?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  @Transform(trimOptional)
  action?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  @Transform(trimOptional)
  module?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  @Transform(trimOptional)
  actor?: string;

  @IsOptional()
  @IsEnum(AuditOutcome)
  outcome?: AuditOutcome;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;
}
