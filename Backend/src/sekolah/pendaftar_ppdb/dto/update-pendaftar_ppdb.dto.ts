import { PartialType } from '@nestjs/swagger';
import { CreatePendaftarPpdbDto } from './create-pendaftar_ppdb.dto';

export class UpdatePendaftarPpdbDto extends PartialType(CreatePendaftarPpdbDto) {}
