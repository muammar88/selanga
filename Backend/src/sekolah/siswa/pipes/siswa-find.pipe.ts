import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  PipeTransform,
  Scope,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { SiswaEntity } from '../entities/siswa.entity';
import { SiswaService } from '../siswa.service';

@Injectable({ scope: Scope.REQUEST })
export class FindSiswaPipe implements PipeTransform {
  constructor(
    @Inject(REQUEST) private request: any,
    private readonly siswaService: SiswaService,
  ) {}

  async transform(value: any): Promise<SiswaEntity | null> {
    const id = parseInt(value, 10);
    const sekolah_id = this.request.user?.sekolah_id;

    if (isNaN(id)) {
      throw new NotFoundException('Format ID Siswa tidak valid');
    }
    if (!sekolah_id) {
      throw new ForbiddenException('Sesi tidak memiliki tenant sekolah.');
    }

    const siswa = await this.siswaService.findOne(id, sekolah_id);
    if (!siswa) {
      throw new NotFoundException(`Siswa dengan ID ${id} tidak ditemukan`);
    }

    return siswa;
  }
}
