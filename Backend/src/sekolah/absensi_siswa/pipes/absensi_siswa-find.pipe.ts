import { Injectable, NotFoundException, PipeTransform, Scope } from '@nestjs/common';
import { AbsensiSiswaService } from '../absensi_siswa.service';
import { AbsensiSiswaEntity } from '../entities/absensi_siswa.entity';

@Injectable({ scope: Scope.REQUEST })
export class FindAbsensiSiswaPipe implements PipeTransform {
  constructor(private readonly absensiSiswaService: AbsensiSiswaService) {}

  async transform(value: any): Promise<AbsensiSiswaEntity | null> {
    const id = parseInt(value, 10);

    if (isNaN(id)) {
      throw new NotFoundException('Format ID Absensi tidak valid');
    }

    const absensiSiswa = await this.absensiSiswaService.findOne(id);
    if (!absensiSiswa) {
      throw new NotFoundException(`Absensi dengan ID ${id} tidak ditemukan`);
    }

    return new AbsensiSiswaEntity(absensiSiswa);
  }
}
