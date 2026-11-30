import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  PipeTransform,
  Scope,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { PermitEntity } from '../entities/permit.entity';
import { PermitService } from '../permit.service';

@Injectable({ scope: Scope.REQUEST })
export class FindPermitPipe implements PipeTransform {
  constructor(
    @Inject(REQUEST) private request: any,
    private readonly permitService: PermitService,
  ) {}

  async transform(value: any): Promise<PermitEntity | null> {
    const id = parseInt(value, 10);
    const sekolah_id = this.request.user?.sekolah_id;

    if (isNaN(id)) {
      throw new NotFoundException('Format ID Permit tidak valid');
    }
    if (!sekolah_id) {
      throw new ForbiddenException('Sesi tidak memiliki tenant sekolah.');
    }

    const permit = await this.permitService.findOne(id, sekolah_id);
    if (!permit) {
      throw new NotFoundException(`Permit dengan ID ${id} tidak ditemukan`);
    }

    return permit;
  }
}
