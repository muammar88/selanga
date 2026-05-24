import { PartialType } from '@nestjs/mapped-types';
import { CreateStrukturOrganisasiDto } from './create-struktur-organisasi.dto';

export class UpdateStrukturOrganisasiDto extends PartialType(CreateStrukturOrganisasiDto) {}
