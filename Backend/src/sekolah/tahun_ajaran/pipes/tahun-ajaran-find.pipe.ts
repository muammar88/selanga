import {
  Inject,
  Injectable,
  NotFoundException,
  PipeTransform,
  Scope,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { TahunAjaranEntity } from '../entities/tahun-ajaran.entity';
import { TahunAjaranService } from '../tahun-ajaran.service';

type TahunAjaranRequest = {
  user?: {
    sekolah_id?: number;
  };
};

@Injectable({ scope: Scope.REQUEST })
export class FindTahunAjaranPipe implements PipeTransform {
  constructor(
    @Inject(REQUEST) private request: TahunAjaranRequest,
    private readonly tahunAjaranService: TahunAjaranService,
  ) {}

  async transform(value: string): Promise<TahunAjaranEntity> {
    const id = parseInt(value, 10);
    const sekolah_id = this.request.user?.sekolah_id;

    if (!Number.isInteger(id) || id < 1 || !sekolah_id) {
      throw new NotFoundException('Format ID tahun ajaran tidak valid');
    }

    const rec = await this.tahunAjaranService.findOne(id, sekolah_id);

    if (!rec) {
      throw new NotFoundException('Tahun ajaran tidak ditemukan');
    }

    return rec;
  }
}
