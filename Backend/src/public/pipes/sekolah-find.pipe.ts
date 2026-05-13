import { Injectable, NotFoundException, PipeTransform } from '@nestjs/common';
import { PublicService } from '../public.service';

@Injectable()
export class FindSekolahPipe implements PipeTransform {
  constructor(private readonly publicService: PublicService) {}

  async transform(value: string) {
    const uuid = value;

    if (!uuid) {
      throw new NotFoundException('UUID Sekolah tidak valid');
    }

    const sekolah = await this.publicService.getLandingDataByUuid(uuid);

    if (!sekolah) {
      throw new NotFoundException(
        `Sekolah dengan UUID ${uuid} tidak ditemukan`,
      );
    }

    return sekolah;
  }
}
