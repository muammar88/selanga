import { Injectable, NotFoundException, PipeTransform } from '@nestjs/common';
import { DaftarJurusanEntity } from '../entities/daftar-jurusan.entity';
import { DaftarJurusanService } from '../daftar_jurusan.service';

@Injectable()
export class FindDaftarJurusanPipe implements PipeTransform {
  constructor(private readonly daftarJurusanService: DaftarJurusanService) {}

  async transform(value: any): Promise<DaftarJurusanEntity | null> {
    const id = parseInt(value, 10);
    if (isNaN(id)) {
      throw new NotFoundException('Format ID Jurusan tidak valid');
    }

    const room = await this.daftarJurusanService.findOne(id);
    if (!room) {
      throw new NotFoundException(`Jurusan dengan ID ${id} tidak ditemukan`);
    }

    return room;
  }
}
