import { PartialType } from '@nestjs/mapped-types';
import { CreateAbsensiSiswaDto } from './create-absensi_siswa.dto';

export class UpdateAbsensiSiswaDto extends PartialType(CreateAbsensiSiswaDto) {}
