import { Injectable, NotFoundException, PipeTransform } from '@nestjs/common';
import { EkstrakulikulerService } from '../ekstrakulikuler.service';

@Injectable()
export class ValidateEkstrakulikulerPipe implements PipeTransform {
  constructor(private readonly ekstrakulikulerService: EkstrakulikulerService) {}

  async transform(value: any) {
    const id = parseInt(value, 10);
    if (isNaN(id)) {
      throw new NotFoundException('Format ID Ekstrakurikuler tidak valid');
    }

    const item = await this.ekstrakulikulerService.findOne(id);
    if (!item) {
      throw new NotFoundException(`Ekstrakurikuler dengan ID ${id} tidak ditemukan`);
    }

    return item;
  }
}
