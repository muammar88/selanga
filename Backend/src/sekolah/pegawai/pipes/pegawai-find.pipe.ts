import { Injectable, NotFoundException, PipeTransform } from '@nestjs/common';
import { PegawaiEntity } from '../entities/pegawai.entity';
import { PegawaiService } from '../pegawai.service';

@Injectable()
export class FindPegawaiPipe implements PipeTransform {
  constructor(private readonly pegawaiService: PegawaiService) {}

  async transform(value: any): Promise<PegawaiEntity | null> {
    const id = parseInt(value, 10);
    if (isNaN(id)) {
      throw new NotFoundException('Format ID Pegawai tidak valid');
    }

    const pegawai = await this.pegawaiService.findOne(id);
    if (!pegawai) {
      throw new NotFoundException(`Pegawai dengan ID ${id} tidak ditemukan`);
    }

    return pegawai;
  }
}
