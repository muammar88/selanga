import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  PipeTransform,
  Scope,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { PegawaiEntity } from '../entities/pegawai.entity';
import { PegawaiService } from '../pegawai.service';

@Injectable({ scope: Scope.REQUEST })
export class FindPegawaiPipe implements PipeTransform {
  constructor(
    @Inject(REQUEST) private request: any,
    private readonly pegawaiService: PegawaiService,
  ) {}

  async transform(value: any): Promise<PegawaiEntity | null> {
    const id = parseInt(value, 10);
    const sekolah_id = this.request.user?.sekolah_id;

    if (isNaN(id)) {
      throw new NotFoundException('Format ID Pegawai tidak valid');
    }
    if (!sekolah_id) {
      throw new ForbiddenException('Sesi tidak memiliki tenant sekolah.');
    }

    const pegawai = await this.pegawaiService.findOne(id, sekolah_id);
    if (!pegawai) {
      throw new NotFoundException(`Pegawai dengan ID ${id} tidak ditemukan`);
    }

    // Keep the verified tenant available to the service layer. The response
    // serializer still excludes it from the public payload.
    pegawai.sekolah_id = sekolah_id;
    return pegawai;
  }
}
