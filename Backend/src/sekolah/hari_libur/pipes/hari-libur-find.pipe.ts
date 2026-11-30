import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  PipeTransform,
  Scope,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { HariLiburEntity } from '../entities/hari-libur.entity';
import { HariLiburService } from '../hari-libur.service';

@Injectable({ scope: Scope.REQUEST })
export class FindHariLiburPipe implements PipeTransform {
  constructor(
    @Inject(REQUEST) private request: any,
    private readonly hariLiburService: HariLiburService,
  ) {}

  async transform(value: any): Promise<HariLiburEntity> {
    const id = parseInt(value, 10);
    const sekolah_id = this.request.user?.sekolah_id;

    if (isNaN(id)) {
      throw new NotFoundException('Format ID hari libur tidak valid');
    }
    if (!sekolah_id) {
      throw new ForbiddenException('Sesi tidak memiliki tenant sekolah.');
    }

    const rec = await this.hariLiburService.findOne(id, sekolah_id);

    if (!rec) {
      throw new NotFoundException('Hari libur tidak ditemukan');
    }

    return rec;
  }
}
