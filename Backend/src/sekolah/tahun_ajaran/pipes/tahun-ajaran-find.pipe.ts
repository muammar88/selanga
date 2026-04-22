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

@Injectable({ scope: Scope.REQUEST })
export class FindTahunAjaranPipe implements PipeTransform {
  constructor(
    @Inject(REQUEST) private request: any,
    private readonly tahunAjaranService: TahunAjaranService,
  ) {}

  async transform(value: any): Promise<TahunAjaranEntity> {
    const id = parseInt(value, 10);
    const sekolah_id = this.request.user?.id;

    if (isNaN(id)) {
      throw new NotFoundException('Format ID tahun ajaran tidak valid');
    }

    const rec = await this.tahunAjaranService.findOne(id, sekolah_id);

    if (!rec) {
      throw new NotFoundException('Tahun ajaran tidak ditemukan');
    }

    return rec;
  }
}
