import { PartialType } from '@nestjs/mapped-types';
import { CreateHariLiburDto } from './create-hari-libur-tahunan.dto';

export class UpdateHariLiburDto extends PartialType(CreateHariLiburDto) {}
