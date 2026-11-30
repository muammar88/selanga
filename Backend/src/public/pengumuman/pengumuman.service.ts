import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { GetPengumumanDto } from './dto/get-pengumuman.dto';
import { StatusPengumuman } from '@prisma/client';

@Injectable()
export class PengumumanService {
  constructor(private prisma: PrismaService) {}

  async findList(uuid: string, query: GetPengumumanDto) {
    const { page = 1, limit = 10, search } = query;

    const sekolah = await this.prisma.sekolah.findUnique({
      where: { uuid },
      select: { id: true },
    });

    if (!sekolah) {
      throw new NotFoundException('Sekolah tidak ditemukan');
    }

    const now = new Date();
    const where: any = {
      sekolah_id: sekolah.id,
      status: StatusPengumuman.PUBLISHED,
      AND: [
        {
          OR: [
            { expiry_at: null },
            { expiry_at: { gte: now } },
          ],
        },
      ],
    };

    if (search) {
      where.AND.push({
        OR: [
          { title: { contains: search, mode: 'insensitive' } },
          { content: { contains: search, mode: 'insensitive' } },
        ],
      });
    }

    const [list, totalData] = await Promise.all([
      this.prisma.pengumuman.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { created_at: 'desc' },
      }),
      this.prisma.pengumuman.count({ where }),
    ]);

    return {
      data: {
        list,
        totalData,
        currentPage: page,
        limit,
        totalPage: Math.ceil(totalData / limit),
      },
    };
  }

  async findDetail(uuid: string, idOrSlug: string) {
    const sekolah = await this.prisma.sekolah.findUnique({
      where: { uuid },
      select: { id: true },
    });

    if (!sekolah) {
      throw new NotFoundException('Sekolah tidak ditemukan');
    }

    const isId = !isNaN(Number(idOrSlug));

    const pengumuman = await this.prisma.pengumuman.findFirst({
      where: {
        ...(isId ? { id: Number(idOrSlug) } : { slug: idOrSlug }),
        sekolah_id: sekolah.id,
        status: StatusPengumuman.PUBLISHED,
        AND: [
          {
            OR: [
              { expiry_at: null },
              { expiry_at: { gte: new Date() } },
            ],
          },
        ],
      },
    });

    if (!pengumuman) {
      throw new NotFoundException('Pengumuman tidak ditemukan');
    }

    return { data: pengumuman };
  }
}
