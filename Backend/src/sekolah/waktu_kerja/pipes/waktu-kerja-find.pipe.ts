import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  PipeTransform,
  Scope,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { WaktuKerjaEntity } from '../entities/waktu-kerja.entity';
import { WaktuKerjaService } from '../waktu-kerja.service';

@Injectable({ scope: Scope.REQUEST })
export class FindWaktuKerjaPipe implements PipeTransform {
  constructor(
    @Inject(REQUEST) private request: any,
    private readonly waktuKerjaService: WaktuKerjaService,
  ) {}

  async transform(value: any): Promise<WaktuKerjaEntity | null> {
    const id = parseInt(value, 10);
    const sekolah_id = this.request.user?.sekolah_id;

    if (isNaN(id)) {
      throw new NotFoundException('Format ID waktu kerja tidak valid');
    }
    if (!sekolah_id) {
      throw new ForbiddenException('Sesi tidak memiliki tenant sekolah.');
    }

    const waktuKerja = await this.waktuKerjaService.findOne(id, sekolah_id);
    if (!waktuKerja) {
      throw new NotFoundException(
        `Waktu kerja dengan ID ${id} tidak ditemukan`,
      );
    }

    return waktuKerja;
  }
}
