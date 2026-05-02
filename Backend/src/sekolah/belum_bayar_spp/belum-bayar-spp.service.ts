import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class BelumBayarSppService {
  constructor(private prisma: PrismaService) {}

  async findAll(
    sekolah_id: number,
    search?: string,
    cursor?: number,
    limit: number = 10,
  ) {
    try {
      const args: Prisma.SiswaFindManyArgs = {
        where: {
          sekolah_id,
          sppSiswa: {
            some: { paid_at: null },
          },
          ...(search
            ? {
                OR: [
                  { name: { contains: search, mode: 'insensitive' } },
                  { nis: { contains: search, mode: 'insensitive' } },
                ],
              }
            : {}),
        },
        select: {
          id: true,
          name: true,
          nis: true,
          kelas: {
            select: { name: true },
          },
          parent: {
            select: { name: true, telegram: true },
          },
          sppSiswa: {
            where: { paid_at: null },
            orderBy: { id: 'asc' },
            select: {
              id: true,
              amount_billed: true,
              billing_month: true,
              billing_year: true,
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

      const siswaList = await this.prisma.siswa.findMany(args);

      let nextCursor: number | null = null;
      if (siswaList.length > limit) {
        siswaList.pop();
        nextCursor = siswaList[siswaList.length - 1].id;
      }

      const list = siswaList.map((s: any) => {
        const totalBilled = s.sppSiswa.reduce(
          (sum, t) => sum + (t.amount_billed || 0),
          0,
        );
        return {
          siswa: {
            id: s.id,
            name: s.name,
            nis: s.nis,
            kelas_name: s.kelas?.name || '-',
            parent_name: s.parent?.name || '-',
            parent_telegram: s.parent?.telegram || '-',
          },
          total_tunggakan: s.sppSiswa.length,
          total_nominal: totalBilled,
          tagihan: s.sppSiswa,
        };
      });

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
