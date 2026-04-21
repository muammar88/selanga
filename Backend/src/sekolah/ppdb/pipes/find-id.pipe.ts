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
import { CreateDto } from '../dto/create.dto';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class FindIdPipe implements PipeTransform {
  constructor(
    private prisma: PrismaService,
    @Inject(REQUEST) private request: Request,
  ) {}

  async transform(id: string) {
    const uuid = this.request.params.uuid;

    const ppdb = await this.prisma.ppdb.findFirst({
      where: {
        id: Number(id),
        sekolah: {
          uuid: uuid as string,
        },
      },
    });

    if (!ppdb) {
      throw new NotFoundException('PPDB tidak ditemukan');
    }

    return Number(id); // ⬅️ return id saja, bukan entity
  }
}

// @Injectable()
// export class FindIdPipe implements PipeTransform {
//   constructor(
//     private prisma: PrismaService,
//     @Inject(REQUEST) private request: Request,
//   ) {}

//   async transform(value: any) {
//     const uuid = this.request.params.uuid as string;
//     const id = Number(this.request.params.id);

//     // ✅ transform ke DTO
//     const dto = plainToInstance(CreateDto, value);

//     // ✅ validasi DTO (class-validator)
//     const errors = await validate(dto);

//     if (errors.length > 0) {
//       const messages = errors
//         .map((err) => Object.values(err.constraints || {}))
//         .flat();

//       throw new BadRequestException(messages);
//     }

//     // ✅ validasi ke database
//     const ppdb = await this.prisma.ppdb.findFirst({
//       where: {
//         id,
//         sekolah: {
//           uuid,
//         },
//       },
//     });

//     if (!ppdb) {
//       throw new NotFoundException('PPDB ID tidak ditemukan');
//     }

//     return dto; // ⬅️ return DTO, bukan value
//   }
// }
