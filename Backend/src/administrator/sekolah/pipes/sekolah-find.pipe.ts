import { Injectable, NotFoundException, PipeTransform } from '@nestjs/common';
import { Sekolah } from '../entities/sekolah.entity';
import { SekolahService } from '../sekolah.service';

@Injectable()
export class FindSekolahPipe implements PipeTransform {
  constructor(private readonly sekolahService: SekolahService) {}

  async transform(value: any): Promise<Sekolah | null> {
    const id = parseInt(value, 10);
    if (isNaN(id)) {
      throw new NotFoundException('Format ID Sekolah tidak valid');
    }

    const sekolah = await this.sekolahService.findOne(id);
    if (!sekolah) {
      throw new NotFoundException(`Sekolah dengan ID ${id} tidak ditemukan`);
    }

    return sekolah;
  }
}
