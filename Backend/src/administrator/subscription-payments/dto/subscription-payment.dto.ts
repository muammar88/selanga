import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsISO8601,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  SubscriptionPaymentMethod,
  SubscriptionPaymentStatus,
} from '@prisma/client';

const trimOptional = ({ value }: { value: unknown }) =>
  typeof value === 'string' && value.trim() ? value.trim() : undefined;

export class CreateSubscriptionPaymentDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  sekolahId: number;

  @IsString()
  @Matches(/^(?!0+$)\d{1,18}$/, {
    message: 'Nominal harus berupa digit rupiah bulat maksimal 18 digit',
  })
  amount: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(120)
  durationMonths: number;

  @IsISO8601({ strict: true })
  paidAt: string;

  @IsEnum(SubscriptionPaymentMethod)
  method: SubscriptionPaymentMethod;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  @Transform(trimOptional)
  reference?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  @Transform(trimOptional)
  note?: string;

  @IsString()
  @Matches(/^[A-Za-z0-9._:-]{16,128}$/)
  requestKey: string;
}

export class FindSubscriptionPaymentsDto {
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
  @IsEnum(SubscriptionPaymentMethod)
  method?: SubscriptionPaymentMethod;

  @IsOptional()
  @IsEnum(SubscriptionPaymentStatus)
  status?: SubscriptionPaymentStatus;

  @IsOptional()
  @IsString()
  @MaxLength(140)
  @Transform(trimOptional)
  search?: string;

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

export class ConfirmSubscriptionPaymentDto {
  @IsString()
  @MaxLength(128)
  expectedRevision: string;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  expectedFeeRevision?: string;
}

export class CancelSubscriptionPaymentDto {
  @IsString()
  @MaxLength(1000)
  reason: string;
}

export class AdjustSubscriptionDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  sekolahId: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(120)
  durationMonths: number;

  @IsString()
  @MaxLength(1000)
  reason: string;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  expectedRevision?: string;
}

export class ProofRevisionDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  expectedRevision?: number;
}

export class UploadProofDto extends ProofRevisionDto {}

export class SubscriptionPaymentIdParam {
  @IsUUID()
  id: string;
}
