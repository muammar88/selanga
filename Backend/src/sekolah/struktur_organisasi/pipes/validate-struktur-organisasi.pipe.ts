import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  PipeTransform,
  Scope,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { StrukturOrganisasiService } from '../struktur-organisasi.service';

@Injectable({ scope: Scope.REQUEST })
export class ValidateStrukturOrganisasiPipe implements PipeTransform {
  constructor(
    @Inject(REQUEST) private readonly request: any,
    private readonly strukturOrganisasiService: StrukturOrganisasiService,
  ) {}

  async transform(value: any) {
    const id = parseInt(value, 10);
    if (isNaN(id)) {
      throw new NotFoundException('Format ID Struktur Organisasi tidak valid');
    }

    const sekolahId = this.request.user?.sekolah_id;
    if (!sekolahId) {
      throw new ForbiddenException('Sesi tidak memiliki tenant sekolah.');
    }

    const item = await this.strukturOrganisasiService.findOne(id, sekolahId);
    if (!item) {
      throw new NotFoundException(`Struktur Organisasi dengan ID ${id} tidak ditemukan`);
    }

    return item;
  }
}
