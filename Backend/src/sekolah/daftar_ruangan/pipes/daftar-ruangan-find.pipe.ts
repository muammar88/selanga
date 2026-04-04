import { Injectable, NotFoundException, PipeTransform } from '@nestjs/common';
import { DaftarRuanganEntity } from '../entities/daftar-ruangan.entity';
import { DaftarRuanganService } from '../daftar_ruangan.service';

@Injectable()
export class FindDaftarRuanganPipe implements PipeTransform {
  constructor(private readonly daftarRuanganService: DaftarRuanganService) {}

  async transform(value: any): Promise<DaftarRuanganEntity | null> {
    const id = parseInt(value, 10);
    if (isNaN(id)) {
      throw new NotFoundException('Format ID Ruangan tidak valid');
    }

    const room = await this.daftarRuanganService.findOne(id);
    if (!room) {
      throw new NotFoundException(`Ruangan dengan ID ${id} tidak ditemukan`);
    }

    return room;
  }
}
