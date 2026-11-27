import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class UpdateSchoolAppConfigDto {
  @IsString()
  @MaxLength(80)
  @Transform(trim)
  @Matches(/^[^\u0000-\u001F\u007F]+$/)
  appName: string;

  @IsString()
  @Matches(/^\d+\.\d+\.\d+$/)
  versionName: string;

  @IsString()
  @Matches(/^#[0-9A-Fa-f]{6}$/)
  primaryColor: string;

  @IsString()
  @Matches(/^#[0-9A-Fa-f]{6}$/)
  secondaryColor: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  revision: number;
}

export class EnqueueSchoolAppBuildDto {
  @IsInt()
  @Min(1)
  @Type(() => Number)
  expectedRevision: number;

  @IsString()
  @Matches(/^[A-Za-z0-9._:-]{16,128}$/)
  requestKey: string;
}

export class FindSchoolAppBuildsDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit = 10;
}

export class FindBuildLogsDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  cursor = 0;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 50;
}
