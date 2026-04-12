import { Injectable, NotFoundException, PipeTransform } from '@nestjs/common';
import { DaftarKelasEntity } from '../entities/daftar-kelas.entity';
import { DaftarKelasService } from '../daftar_kelas.service';

@Injectable()
export class FindDaftarKelasPipe implements PipeTransform {
  constructor(private readonly daftarKelasService: DaftarKelasService) {}

  async transform(value: any): Promise<DaftarKelasEntity | null> {
    const id = parseInt(value, 10);
    if (isNaN(id)) {
      throw new NotFoundException('Format ID Kelas tidak valid');
    }

    const item = await this.daftarKelasService.findOne(id);
    if (!item) {
      throw new NotFoundException(`Kelas dengan ID ${id} tidak ditemukan`);
    }

    return item;
  }
}
