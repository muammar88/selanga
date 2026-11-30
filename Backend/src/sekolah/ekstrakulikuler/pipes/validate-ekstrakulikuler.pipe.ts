import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  PipeTransform,
  Scope,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { EkstrakulikulerService } from '../ekstrakulikuler.service';

@Injectable({ scope: Scope.REQUEST })
export class ValidateEkstrakulikulerPipe implements PipeTransform {
  constructor(
    @Inject(REQUEST) private readonly request: any,
    private readonly ekstrakulikulerService: EkstrakulikulerService,
  ) {}

  async transform(value: any) {
    const id = parseInt(value, 10);
    if (isNaN(id)) {
      throw new NotFoundException('Format ID Ekstrakurikuler tidak valid');
    }

    const sekolahId = this.request.user?.sekolah_id;
    if (!sekolahId) {
      throw new ForbiddenException('Sesi tidak memiliki tenant sekolah.');
    }

    const item = await this.ekstrakulikulerService.findOne(id, sekolahId);
    if (!item) {
      throw new NotFoundException(`Ekstrakurikuler dengan ID ${id} tidak ditemukan`);
    }

    return item;
  }
}
