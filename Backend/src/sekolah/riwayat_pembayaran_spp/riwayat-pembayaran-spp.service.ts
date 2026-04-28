import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class RiwayatPembayaranSppService {
  constructor(private prisma: PrismaService) {}

  async findAll(
    sekolah_id: number,
    search?: string,
    cursor?: number,
    limit: number = 10,
  ) {
    try {
      const args: Prisma.SppSiswaFindManyArgs = {
        where: {
          sekolah_id,
          ...(search
            ? {
                siswa: {
                  name: { contains: search, mode: 'insensitive' },
                },
              }
            : {}),
        },
        select: {
          id: true,
          amount_billed: true,
          amount_paid: true,
          billing_month: true,
          billing_year: true,
          paid_at: true,
          siswa: {
            select: {
              name: true,
              nis: true,
            },
          },
          installment_info: {
            select: {
              installment_number: true,
              description: true,
            },
          },
        },
        take: limit + 1,
        orderBy: { id: 'desc' },
      };

      if (cursor) {
        args.cursor = { id: cursor };
        args.skip = 1;
      }

      const tagihan = await this.prisma.sppSiswa.findMany(args);

      let nextCursor: number | null = null;
      if (tagihan.length > limit) {
        tagihan.pop();
        nextCursor = tagihan[tagihan.length - 1].id;
      }

      const list = tagihan.map((t) => ({
        ...t,
        is_paid: t.amount_paid >= (t.amount_billed || 0),
      }));

      return {
        data: {
          list,
          last_id: nextCursor,
          limit,
        },
      };
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal mengambil data semua riwayat SPP',
      );
    }
  }
}
