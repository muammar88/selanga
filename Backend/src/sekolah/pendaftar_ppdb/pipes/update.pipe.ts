import {
  Injectable,
  PipeTransform,
  BadRequestException,
  NotFoundException,
  Inject,
} from '@nestjs/common';
import { REQUEST } from '@nestjs/core';
import { Request } from 'express';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { UpdatePendaftarPpdbDto } from '../dto/update.dto';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class UpdatePipe implements PipeTransform {
  constructor(
    private prisma: PrismaService,
    @Inject(REQUEST) private request: Request,
  ) {}

  async transform(value: any) {
    const uuid = this.request.params.uuid as string;
    const dto = plainToInstance(UpdatePendaftarPpdbDto, value);

    const errors = await validate(dto);

    if (errors.length > 0) {
      const messages = errors
        .map((err) => Object.values(err.constraints || {}))
        .flat();

      throw new BadRequestException(messages);
    }

    if (dto.ppdb_id) {
      const ppdb = await this.prisma.ppdb.findFirst({
        where: {
          id: dto.ppdb_id,
          sekolah: {
            uuid,
          },
        },
      });

      if (!ppdb) {
        throw new NotFoundException('Sesi PPDB tidak ditemukan');
      }
    }

    return dto;
  }
}
