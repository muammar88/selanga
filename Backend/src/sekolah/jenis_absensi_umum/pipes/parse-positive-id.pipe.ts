import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

@Injectable()
export class ParsePositiveIdPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    const id = Number(value);

    if (!Number.isSafeInteger(id) || id < 1) {
      throw new BadRequestException(
        'ID jenis absensi umum harus berupa bilangan bulat positif.',
      );
    }

    return id;
  }
}
