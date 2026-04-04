import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class JabatanService {
  constructor(private prisma: PrismaService) {}

  async findAllOptions(sekolah_id: number) {
    try {
      const jabatans = await this.prisma.jabatanSekolah.findMany({
        where: {
          sekolah_id: sekolah_id,
        },
        orderBy: {
          name: 'asc',
        },
        select: {
          id: true,
          name: true,
        },
      });
      return {
        data: jabatans,
      };
    } catch (error) {
      throw new InternalServerErrorException(
        'Gagal mengambil data jabatan sekolah',
      );
    }
  }
}
