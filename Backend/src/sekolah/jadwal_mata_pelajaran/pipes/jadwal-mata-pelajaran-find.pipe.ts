import {
  Inject,
  Injectable,
  NotFoundException,
  PipeTransform,
  Scope,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { JadwalMataPelajaranService } from '../jadwal-mata-pelajaran.service';

@Injectable({ scope: Scope.REQUEST })
export class FindJadwalMataPelajaranPipe implements PipeTransform {
  constructor(
    @Inject(REQUEST) private request: any,
    private readonly jadwalMataPelajaranService: JadwalMataPelajaranService,
  ) {}

  async transform(value: any): Promise<any> {
    const id = parseInt(value, 10);
    const sekolah_id = this.request.user?.sekolah_id;

    if (isNaN(id)) {
      throw new NotFoundException(
        'Format ID Jadwal Mata Pelajaran tidak valid',
      );
    }

    const result = await this.jadwalMataPelajaranService.findOne(
      id,
      sekolah_id,
      {
        role: this.request.user?.role,
        pegawai_id: this.request.user?.id,
      },
    );
    return result.data;
  }
}
