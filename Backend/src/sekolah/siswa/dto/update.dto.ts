import { PartialType } from '@nestjs/mapped-types';
import { CreateSiswaDto } from './create.dto';

export class UpdateSiswaDto extends PartialType(CreateSiswaDto) {}
