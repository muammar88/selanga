import { PartialType } from '@nestjs/mapped-types';
import { CreateGrupDto } from './create-grup.dto';

export class UpdateGrupDto extends PartialType(CreateGrupDto) {}
