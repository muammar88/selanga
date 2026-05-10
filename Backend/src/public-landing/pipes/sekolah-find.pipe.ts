import { Injectable, NotFoundException, PipeTransform } from '@nestjs/common';
import { PublicLandingService } from '../public-landing.service';

@Injectable()
export class FindSekolahPipe implements PipeTransform {
  constructor(private readonly publicLandingService: PublicLandingService) {}

  async transform(value: string) {
    const uuid = value;

    if (!uuid) {
      throw new NotFoundException('UUID Sekolah tidak valid');
    }

    const sekolah = await this.publicLandingService.getLandingDataByUuid(uuid);

    if (!sekolah) {
      throw new NotFoundException(
        `Sekolah dengan UUID ${uuid} tidak ditemukan`,
      );
    }

    return sekolah;
  }
}
