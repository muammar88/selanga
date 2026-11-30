import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  PipeTransform,
  Scope,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { GrupService } from '../grup.service';
import { GrupEntity } from '../entities/grup.entity';

@Injectable({ scope: Scope.REQUEST })
export class FindGrupPipe implements PipeTransform {
  constructor(
    @Inject(REQUEST) private request: any,
    private readonly grupService: GrupService,
  ) {}

  async transform(value: any): Promise<GrupEntity | null> {
    const id = parseInt(value, 10);
    const sekolah_id = this.request.user?.sekolah_id;

    if (isNaN(id)) {
      throw new NotFoundException('Format ID Grup tidak valid');
    }
    if (!sekolah_id) {
      throw new ForbiddenException('Sesi tidak memiliki tenant sekolah.');
    }

    const group = await this.grupService.findOne(id, sekolah_id);
    if (!group) {
      throw new NotFoundException(`Grup dengan ID ${id} tidak ditemukan`);
    }

    return group;
  }
}
