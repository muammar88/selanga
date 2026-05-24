import {
  Injectable,
  PipeTransform,
  NotFoundException,
  Inject,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { Request } from 'express';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class ValidateJalurPpdbPipe implements PipeTransform {
  constructor(
    private prisma: PrismaService,
    @Inject(REQUEST) private request: Request,
  ) {}

  async transform(id: string) {
    const uuid = this.request.params.sekolah_uuid;

    const jalur = await this.prisma.ppdbJalur.findFirst({
      where: {
        id: Number(id),
        ppdb: {
          sekolah: { uuid: uuid as string },
        },
      },
    });

    if (!jalur) {
      throw new NotFoundException(
        `Jalur PPDB dengan ID ${id} tidak ditemukan`,
      );
    }

    return jalur;
  }
}
