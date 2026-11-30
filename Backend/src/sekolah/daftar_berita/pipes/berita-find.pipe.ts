import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  PipeTransform,
  Scope,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { DaftarBeritaService } from '../daftar_berita.service';
import { BeritaEntity } from '../entities/berita.entity';

@Injectable({ scope: Scope.REQUEST })
export class FindBeritaPipe implements PipeTransform {
  constructor(
    @Inject(REQUEST) private request: any,
    private readonly daftarBeritaService: DaftarBeritaService,
  ) {}

  async transform(value: any): Promise<BeritaEntity | null> {
    const id = parseInt(value, 10);

    if (isNaN(id)) {
      throw new NotFoundException('Format ID Berita tidak valid');
    }

    const sekolahId = this.request.user?.sekolah_id;
    if (!sekolahId) {
      throw new ForbiddenException('Sesi tidak memiliki tenant sekolah.');
    }

    const berita = await this.daftarBeritaService.findOne(id, sekolahId);
    if (!berita) {
      throw new NotFoundException(`Berita dengan ID ${id} tidak ditemukan`);
    }

    return new BeritaEntity(berita);
  }
}
