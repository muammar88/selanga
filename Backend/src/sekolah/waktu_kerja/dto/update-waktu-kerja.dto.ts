import { PartialType } from '@nestjs/mapped-types';
import { CreateWaktuKerjaDto } from './create-waktu-kerja.dto';

export class UpdateWaktuKerjaDto extends PartialType(CreateWaktuKerjaDto) {}
