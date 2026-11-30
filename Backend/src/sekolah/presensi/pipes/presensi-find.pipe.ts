import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  PipeTransform,
  Scope,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { PresensiEntity } from '../entities/presensi.entity';
import { PresensiService } from '../presensi.service';

@Injectable({ scope: Scope.REQUEST })
export class FindPresensiPipe implements PipeTransform {
  constructor(
    @Inject(REQUEST) private request: any,
    private readonly presensiService: PresensiService,
  ) {}

  async transform(value: any): Promise<PresensiEntity | null> {
    const id = parseInt(value, 10);
    const sekolah_id = this.request.user?.sekolah_id;

    if (isNaN(id)) {
      throw new NotFoundException('Format ID Permit tidak valid');
    }
    if (!sekolah_id) {
      throw new ForbiddenException('Sesi tidak memiliki tenant sekolah.');
    }

    const presensi = await this.presensiService.findOne(id, sekolah_id);
    if (!presensi) {
      throw new NotFoundException(`Presensi dengan ID ${id} tidak ditemukan`);
    }

    return presensi;
  }
}
