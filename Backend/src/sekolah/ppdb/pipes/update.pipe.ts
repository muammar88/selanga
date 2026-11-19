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
import { UpdateDto } from '../dto/update.dto';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class UpdatePipe implements PipeTransform {
  constructor(
    private prisma: PrismaService,
    @Inject(REQUEST) private request: Request,
  ) {}

  async transform(value: unknown) {
    const uuid = this.request.params.uuid as string;

    // ✅ inject uuid ke DTO
    const data = {
      ...(value as Record<string, unknown>),
      uuid,
    };

    // ✅ transform ke DTO
    const dto = plainToInstance(UpdateDto, data);

    // ✅ validasi DTO (class-validator)
    const errors = await validate(dto);

    if (errors.length > 0) {
      const messages = errors
        .map((err) => Object.values(err.constraints || {}))
        .flat();

      throw new BadRequestException(messages);
    }

    // ✅ validasi ke database
    if (dto.tahun_ajaran_id !== undefined) {
      const tahunAjaran = await this.prisma.tahunAjaran.findFirst({
        where: {
          id: dto.tahun_ajaran_id,
          sekolah: {
            uuid,
          },
        },
      });

      if (!tahunAjaran) {
        throw new NotFoundException('Tahun ajaran tidak ditemukan');
      }
    }

    return dto; // ⬅️ return DTO, bukan value
  }
}
