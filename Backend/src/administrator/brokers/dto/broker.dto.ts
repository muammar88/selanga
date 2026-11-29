import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsEnum,
  IsISO8601,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  BrokerFeePaymentStatus,
  SubscriptionPaymentMethod,
} from '@prisma/client';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateBrokerDto {
  @Transform(trim)
  @IsString()
  @MaxLength(120)
  name: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(40)
  phone?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  bankName?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(80)
  accountNumber?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(120)
  accountHolder?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(1000)
  note?: string;
}

export class UpdateBrokerDto extends CreateBrokerDto {}

export class FindBrokersDto {
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(140)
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
  limit = 10;
}

export class BrokerFeePaymentAllocationDto {
  @IsString()
  @Matches(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  )
  accrualId: string;

  @IsString()
  @Matches(/^(?!0+$)\d{1,18}$/)
  amount: string;
}

export class CreateBrokerFeePaymentDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  brokerId: number;

  @IsString()
  @Matches(/^(?!0+$)\d{1,18}$/)
  amount: string;

  @IsISO8601({ strict: true })
  paidAt: string;

  @IsEnum(SubscriptionPaymentMethod)
  method: SubscriptionPaymentMethod;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(120)
  reference?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(1000)
  note?: string;

  @IsString()
  @Matches(/^[A-Za-z0-9._:-]{16,128}$/)
  requestKey: string;

  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => BrokerFeePaymentAllocationDto)
  allocations: BrokerFeePaymentAllocationDto[];
}

export class FindBrokerFeeAccrualsDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  brokerId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  sekolahId?: number;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  transactionNumber?: string;

  @IsOptional()
  @IsIn(['BELUM_DIBAYAR', 'SEBAGIAN', 'LUNAS'])
  balanceStatus?: 'BELUM_DIBAYAR' | 'SEBAGIAN' | 'LUNAS';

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
  limit = 10;
}

export class FindBrokerFeePaymentsDto {
  @IsOptional()
  @IsEnum(BrokerFeePaymentStatus)
  status?: BrokerFeePaymentStatus;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(140)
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
  limit = 10;
}

export class VoidBrokerFeePaymentDto {
  @Transform(trim)
  @IsString()
  @MaxLength(1000)
  reason: string;
}
