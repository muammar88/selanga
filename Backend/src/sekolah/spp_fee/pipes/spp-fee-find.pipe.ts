import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  PipeTransform,
  Scope,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { SppFee } from '../entities/spp-fee.entity';
import { SppFeeService } from '../spp-fee.service';

@Injectable({ scope: Scope.REQUEST })
export class FindSppFeePipe implements PipeTransform {
  constructor(
    @Inject(REQUEST) private request: any,
    private readonly sppFeeService: SppFeeService,
  ) {}

  async transform(value: any): Promise<SppFee> {
    const id = parseInt(value, 10);
    const sekolah_id = this.request.user?.sekolah_id;

    if (isNaN(id)) {
      throw new NotFoundException('Format ID SPP Fee tidak valid');
    }
    if (!sekolah_id) {
      throw new ForbiddenException('Sesi tidak memiliki tenant sekolah.');
    }

    const sppFee = await this.sppFeeService.findOne(id, sekolah_id);
    if (!sppFee) {
      throw new NotFoundException(`SPP Fee dengan ID ${id} tidak ditemukan`);
    }

    return sppFee;
  }
}
