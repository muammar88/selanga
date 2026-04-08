import { PartialType } from '@nestjs/mapped-types';
import { CreateDaftarKelasDto } from './create-daftar-kelas.dto';

export class UpdateDaftarKelasDto extends PartialType(CreateDaftarKelasDto) {}
