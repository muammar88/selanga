import { Injectable, NotFoundException, PipeTransform } from '@nestjs/common';

import { SekolahService } from '../sekolah.service';

@Injectable()
export class FindSekolahPipe implements PipeTransform {
  constructor(private readonly sekolahService: SekolahService) {}

  async transform(value: string) {
    const uuid = value;

    if (!uuid) {
      throw new NotFoundException('UUID Sekolah tidak valid');
    }

    const sekolah = await this.sekolahService.findOneByUUID(uuid);

    if (!sekolah) {
      throw new NotFoundException(
        `Sekolah dengan UUID ${uuid} tidak ditemukan`,
      );
    }

    console.log('__________11');
    console.log(sekolah);
    console.log('__________11');

    return sekolah;
  }
}
