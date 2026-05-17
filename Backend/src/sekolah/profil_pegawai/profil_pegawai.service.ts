import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class ProfilPegawaiService {
  constructor(private prisma: PrismaService) {}

  async getProfile(pegawaiId: number) {
    const pegawai = await this.prisma.pegawai.findUnique({
      where: { id: pegawaiId },
      include: {
        jabatanSekolah: true,
        sekolah: true,
      },
    });

    if (!pegawai) {
      throw new NotFoundException('Profil pegawai tidak ditemukan');
    }

    const { password, refresh_token, ...cleanProfile } = pegawai;
    return cleanProfile;
  }
}
