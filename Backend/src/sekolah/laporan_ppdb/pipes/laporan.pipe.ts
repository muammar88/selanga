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
export class LaporanPipe implements PipeTransform {
  constructor(
    private prisma: PrismaService,
    @Inject(REQUEST) private request: Request,
  ) {}

  async transform(value: any) {
    const uuid = this.request.params.uuid as string;
    
    // If ppdb_id is provided, check if it exists for this school
    if (value.ppdb_id) {
      const ppdb = await this.prisma.ppdb.findFirst({
        where: {
          id: Number(value.ppdb_id),
          sekolah: {
            uuid,
          },
        },
      });

      if (!ppdb) {
        throw new NotFoundException('Sesi PPDB tidak ditemukan');
      }
    }

    return value;
  }
}
