import { PartialType } from '@nestjs/mapped-types';
import { CreateDaftarJurusanDto } from './create-daftar-jurusan.dto';

export class UpdateDaftarJurusanDto extends PartialType(
  CreateDaftarJurusanDto,
) {}
