import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class BeritaService {
  constructor(private prisma: PrismaService) {}

  async findList(
    uuid: string,
    search?: string,
    tag?: string,
    sort?: string,
    page: number = 1,
    limit: number = 6,
  ) {
    try {
      const sekolah = await this.prisma.sekolah.findUnique({
        where: { uuid },
      });

      if (!sekolah) throw new NotFoundException('Sekolah tidak ditemukan');

      const skip = (page - 1) * limit;

      const where: Prisma.BeritaWhereInput = {
        sekolah_id: sekolah.id,
        status: 'PUBLISHED',
        ...(search
          ? {
              OR: [
                { title: { contains: search, mode: 'insensitive' } },
                { excerpt: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
        ...(tag
          ? {
              berita_tags: {
                some: {
                  tag: {
                    name: tag,
                  },
                },
              },
            }
          : {}),
      };

      let orderBy: Prisma.BeritaOrderByWithRelationInput = {
        published_at: 'desc',
      };
      if (sort === 'terpopuler') {
        orderBy = { views: 'desc' };
      }

      // Siapkan query untuk unggulan (hanya dijalankan jika kondisi terpenuhi)
      const fetchUnggulan =
        page === 1 && !search && !tag
          ? this.prisma.berita.findMany({
              where: {
                sekolah_id: sekolah.id,
                status: 'PUBLISHED',
                is_unggulan: true,
              },
              include: {
                berita_tags: {
                  include: { tag: true },
                },
              },
              take: 3,
              orderBy: { published_at: 'desc' },
            })
          : Promise.resolve([]);

      // Eksekusi semua query secara paralel
      const [berita, total, unggulan, populer] = await Promise.all([
        this.prisma.berita.findMany({
          where,
          include: {
            berita_tags: {
              include: { tag: true },
            },
          },
          orderBy,
          skip,
          take: Number(limit),
        }),
        this.prisma.berita.count({ where }),
        fetchUnggulan,
        this.prisma.berita.findMany({
          where: {
            sekolah_id: sekolah.id,
            status: 'PUBLISHED',
          },
          include: {
            berita_tags: {
              include: { tag: true },
            },
          },
          orderBy: { views: 'desc' },
          take: 5,
        }),
      ]);

      // Map thumbnails
      const mapThumbnail = (b) => ({
        ...b,
        thumbnail_url: b.thumbnail
          ? `/public/sekolah/${b.sekolah_id}/berita/${b.thumbnail}`
          : null,
      });

      return {
        data: {
          list: berita.map(mapThumbnail),
          total,
          unggulan: unggulan.map(mapThumbnail),
          populer: populer.map(mapThumbnail),
        },
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal mengambil daftar berita');
    }
  }

  async findDetail(uuid: string, slug: string) {
    try {
      const sekolah = await this.prisma.sekolah.findUnique({
        where: { uuid },
      });

      if (!sekolah) throw new NotFoundException('Sekolah tidak ditemukan');

      // Update views first
      await this.prisma.berita.updateMany({
        where: {
          sekolah_id: sekolah.id,
          slug,
          status: 'PUBLISHED',
        },
        data: {
          views: { increment: 1 },
        },
      });

      const berita = await this.prisma.berita.findFirst({
        where: {
          sekolah_id: sekolah.id,
          slug,
          status: 'PUBLISHED',
        },
        include: {
          berita_tags: {
            include: { tag: true },
          },
        },
      });

      if (!berita) throw new NotFoundException('Berita tidak ditemukan');

      return {
        data: {
          ...berita,
          thumbnail_url: berita.thumbnail
            ? `/public/sekolah/${berita.sekolah_id}/berita/${berita.thumbnail}`
            : null,
        },
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Gagal mengambil detail berita');
    }
  }
}
