import { PartialType } from '@nestjs/swagger';
import { CreateDto } from './create.dto';

export class UpdatePendaftarPpdbDto extends PartialType(CreateDto) {}
