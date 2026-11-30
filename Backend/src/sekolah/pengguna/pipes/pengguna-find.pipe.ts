import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  PipeTransform,
  Scope,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { PenggunaEntity } from '../entities/pengguna.entity';
import { PenggunaService } from '../pengguna.service';

@Injectable({ scope: Scope.REQUEST })
export class FindPenggunaPipe implements PipeTransform {
  constructor(
    @Inject(REQUEST) private readonly request: any,
    private readonly penggunaService: PenggunaService,
  ) {}

  async transform(value: any): Promise<PenggunaEntity> {
    const id = parseInt(value, 10);
    if (isNaN(id)) {
      throw new NotFoundException('ID Pengguna tidak valid');
    }

    const sekolahId = this.request.user?.sekolah_id;
    if (!sekolahId) {
      throw new ForbiddenException('Sesi tidak memiliki tenant sekolah.');
    }

    return this.penggunaService.findOne(id, sekolahId);
  }
}
