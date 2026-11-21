import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { toPegawaiPhotoUrl } from 'src/sekolah/pegawai/pegawai-photo';

@Injectable()
export class StrukturService {
  constructor(private prisma: PrismaService) {}

  async getStrukturBySekolah(uuid: string) {
    const sekolah = await this.prisma.sekolah.findUnique({
      where: { uuid },
    });

    if (!sekolah) {
      throw new NotFoundException('Sekolah tidak ditemukan');
    }

    const struktur = await (this.prisma.strukturOrganisasi as any).findMany({
      where: {
        sekolah_id: sekolah.id,
      },
      include: {
        pegawai: {
          select: {
            id: true,
            name: true,
            nip: true,
            photo: true,
            gender: true,
            jabatanSekolah: {
              select: {
                name: true,
              },
            },
          },
        },
      },
      orderBy: {
        sort_order: 'asc',
      },
    });

    return {
      status: 'success',
      data: struktur.map((item) => ({
        ...item,
        pegawai: item.pegawai
          ? {
              ...item.pegawai,
              photo: toPegawaiPhotoUrl(sekolah.id, item.pegawai.photo),
            }
          : null,
      })),
    };
  }
}
