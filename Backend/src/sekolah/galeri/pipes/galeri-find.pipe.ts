import {
  ForbiddenException,
  Inject,
  Injectable,
  PipeTransform,
  Scope,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { GaleriEntity } from '../entities/galeri.entity';
import { GaleriService } from '../galeri.service';

@Injectable({ scope: Scope.REQUEST })
export class FindGaleriPipe implements PipeTransform {
  constructor(
    @Inject(REQUEST) private request: any,
    private readonly galeriService: GaleriService,
  ) {}

  async transform(value: any): Promise<GaleriEntity> {
    const sekolah_id = this.request.user?.sekolah_id;

    if (!sekolah_id) {
      throw new ForbiddenException('Sesi tidak memiliki tenant sekolah.');
    }

    return await this.galeriService.findOne(Number(value), sekolah_id);
  }
}
