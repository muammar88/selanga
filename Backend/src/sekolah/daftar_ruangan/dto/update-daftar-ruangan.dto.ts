import { PartialType } from '@nestjs/mapped-types';
import { CreateDaftarRuanganDto } from './create-daftar-ruangan.dto';

export class UpdateDaftarRuanganDto extends PartialType(
  CreateDaftarRuanganDto,
) {}
