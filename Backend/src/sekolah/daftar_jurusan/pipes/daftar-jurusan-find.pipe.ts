import {
  Inject,
  Injectable,
  NotFoundException,
  PipeTransform,
  Scope,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { DaftarJurusanService } from '../daftar_jurusan.service';
import { DaftarJurusanEntity } from '../entities/daftar-jurusan.entity';

@Injectable({ scope: Scope.REQUEST })
export class FindDaftarJurusanPipe implements PipeTransform {
  constructor(
    @Inject(REQUEST) private request: any,
    private readonly daftarJurusanService: DaftarJurusanService,
  ) {}

  async transform(value: any): Promise<DaftarJurusanEntity | null> {
    const id = parseInt(value, 10);
    const sekolah_id = this.request.user?.id;

    if (isNaN(id)) {
      throw new NotFoundException('Format ID Jurusan tidak valid');
    }

    const room = await this.daftarJurusanService.findOne(id, sekolah_id);
    if (!room) {
      throw new NotFoundException(`Jurusan dengan ID ${id} tidak ditemukan`);
    }

    return room;
  }
}
