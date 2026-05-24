import { Injectable, NotFoundException, PipeTransform } from '@nestjs/common';
import { StrukturOrganisasiService } from '../struktur-organisasi.service';

@Injectable()
export class ValidateStrukturOrganisasiPipe implements PipeTransform {
  constructor(private readonly strukturOrganisasiService: StrukturOrganisasiService) {}

  async transform(value: any) {
    const id = parseInt(value, 10);
    if (isNaN(id)) {
      throw new NotFoundException('Format ID Struktur Organisasi tidak valid');
    }

    const item = await this.strukturOrganisasiService.findOne(id);
    if (!item) {
      throw new NotFoundException(`Struktur Organisasi dengan ID ${id} tidak ditemukan`);
    }

    return item;
  }
}
