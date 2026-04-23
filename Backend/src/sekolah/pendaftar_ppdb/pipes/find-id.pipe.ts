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
export class FindIdPipe implements PipeTransform {
  constructor(
    private prisma: PrismaService,
    @Inject(REQUEST) private request: Request,
  ) {}

  async transform(value: any) {
    const uuid = this.request.params.uuid as string;
    const id = parseInt(value, 10);

    const pendaftar = await this.prisma.pendaftarPpdb.findFirst({
      where: {
        id,
        sekolah: {
          uuid,
        },
      },
    });

    if (!pendaftar) {
      throw new NotFoundException('Pendaftar tidak ditemukan');
    }

    return id;
  }
}
