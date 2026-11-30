import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  PipeTransform,
  Scope,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { DaftarKelasEntity } from '../entities/daftar-kelas.entity';
import { DaftarKelasService } from '../daftar_kelas.service';

@Injectable({ scope: Scope.REQUEST })
export class FindDaftarKelasPipe implements PipeTransform {
  constructor(
    @Inject(REQUEST) private readonly request: any,
    private readonly daftarKelasService: DaftarKelasService,
  ) {}

  async transform(value: any): Promise<DaftarKelasEntity | null> {
    const id = parseInt(value, 10);
    if (isNaN(id)) {
      throw new NotFoundException('Format ID Kelas tidak valid');
    }

    const sekolah_id = this.request.user?.sekolah_id;
    if (!sekolah_id) {
      throw new ForbiddenException('Sesi tidak memiliki tenant sekolah.');
    }

    const item = await this.daftarKelasService.findOne(id, sekolah_id);
    if (!item) {
      throw new NotFoundException(`Kelas dengan ID ${id} tidak ditemukan`);
    }

    return item;
  }
}
