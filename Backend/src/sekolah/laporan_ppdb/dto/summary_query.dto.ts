import { IsOptional, IsString } from 'class-validator';
import { Type } from 'class-transformer';

export class SummaryQueryDto {
  @IsOptional()
  @Type(() => Number)
  ppdb_id?: number;
}
