import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class GalleryService {
  constructor(private prisma: PrismaService) {}

  async findList(uuid: string, query: any) {
    const { page = 1, limit = 10 } = query;

    const sekolah = await this.prisma.sekolah.findUnique({
      where: { uuid },
      select: { id: true },
    });

    if (!sekolah) {
      throw new NotFoundException('Sekolah tidak ditemukan');
    }

    const where = {
      sekolah_id: sekolah.id,
    };

    const [list, totalData] = await Promise.all([
      this.prisma.gallery.findMany({
        where,
        include: {
          imagePhoto: {
            take: 1, // Ambil 1 foto untuk thumbnail cover
          },
          _count: {
            select: {
              imagePhoto: true,
            },
          },
        },
        skip: (page - 1) * limit,
        take: Number(limit),
        orderBy: { created_at: 'desc' },
      }),
      this.prisma.gallery.count({ where }),
    ]);

    return {
      data: {
        list,
        totalData,
        currentPage: Number(page),
        limit: Number(limit),
        totalPage: Math.ceil(totalData / limit),
      },
    };
  }

  async findDetail(uuid: string, id: number) {
    const sekolah = await this.prisma.sekolah.findUnique({
      where: { uuid },
      select: { id: true },
    });

    if (!sekolah) {
      throw new NotFoundException('Sekolah tidak ditemukan');
    }

    const gallery = await this.prisma.gallery.findFirst({
      where: {
        id: id,
        sekolah_id: sekolah.id,
      },
      include: {
        imagePhoto: true,
      },
    });

    if (!gallery) {
      throw new NotFoundException('Gallery tidak ditemukan');
    }

    return { data: gallery };
  }
}
