import {
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { Prisma, StatusPengumuman } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class PengumumanPegawaiService {
  constructor(private prisma: PrismaService) {}

  async findAll(
    sekolah_id: number,
    search?: string,
    status?: StatusPengumuman,
    page: number = 1,
    limit: number = 10,
  ) {
    try {
      const skip = (page - 1) * limit;

      const where: Prisma.PengumumanWhereInput = {
        sekolah_id,
        ...(status ? { status } : {}),
        ...(search
          ? {
              OR: [
                { title: { contains: search, mode: 'insensitive' } },
                { content: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      };

      const [data, total] = await Promise.all([
        this.prisma.pengumuman.findMany({
          where,
          orderBy: { created_at: 'desc' },
          skip,
          take: Number(limit),
        }),
        this.prisma.pengumuman.count({ where }),
      ]);

      return { data: { list: data, total } };
    } catch (error) {
      throw new InternalServerErrorException('Gagal mengambil data pengumuman');
    }
  }
}
