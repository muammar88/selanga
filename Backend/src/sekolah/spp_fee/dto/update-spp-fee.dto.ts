import { PartialType } from '@nestjs/swagger';
import { CreateSppFeeDto } from './create-spp-fee.dto';

export class UpdateSppFeeDto extends PartialType(CreateSppFeeDto) {}
