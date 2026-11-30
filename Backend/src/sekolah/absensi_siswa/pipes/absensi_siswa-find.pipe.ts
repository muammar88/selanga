import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  PipeTransform,
  Scope,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { AbsensiSiswaService } from '../absensi_siswa.service';
import { AbsensiSiswaEntity } from '../entities/absensi_siswa.entity';

@Injectable({ scope: Scope.REQUEST })
export class FindAbsensiSiswaPipe implements PipeTransform {
  constructor(
    @Inject(REQUEST) private readonly request: any,
    private readonly absensiSiswaService: AbsensiSiswaService,
  ) {}

  async transform(value: any): Promise<AbsensiSiswaEntity | null> {
    const id = parseInt(value, 10);

    if (isNaN(id)) {
      throw new NotFoundException('Format ID Absensi tidak valid');
    }
    const sekolah_id = this.request.user?.sekolah_id;
    if (!sekolah_id) {
      throw new ForbiddenException('Sesi tidak memiliki tenant sekolah.');
    }

    const absensiSiswa = await this.absensiSiswaService.findOne(
      id,
      sekolah_id,
    );
    if (!absensiSiswa) {
      throw new NotFoundException(`Absensi dengan ID ${id} tidak ditemukan`);
    }

    return new AbsensiSiswaEntity(absensiSiswa);
  }
}
