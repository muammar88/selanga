import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  PipeTransform,
  Scope,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { DaftarRuanganService } from '../daftar_ruangan.service';
import { DaftarRuanganEntity } from '../entities/daftar-ruangan.entity';

@Injectable({ scope: Scope.REQUEST })
export class FindDaftarRuanganPipe implements PipeTransform {
  constructor(
    @Inject(REQUEST) private request: any,
    private readonly daftarRuanganService: DaftarRuanganService,
  ) {}

  async transform(value: any): Promise<DaftarRuanganEntity | null> {
    const id = parseInt(value, 10);
    const sekolah_id = this.request.user?.sekolah_id;

    if (isNaN(id)) {
      throw new NotFoundException('Format ID Ruangan tidak valid');
    }
    if (!sekolah_id) {
      throw new ForbiddenException('Sesi tidak memiliki tenant sekolah.');
    }

    const room = await this.daftarRuanganService.findOne(id, sekolah_id);
    if (!room) {
      throw new NotFoundException(`Ruangan dengan ID ${id} tidak ditemukan`);
    }

    return room;
  }
}
