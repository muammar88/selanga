import { PartialType } from '@nestjs/swagger';
import { CreateTahunAjaranDto } from './create.dto';

export class UpdateTahunAjaranDto extends PartialType(CreateTahunAjaranDto) {}
