import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { toPegawaiPhotoUrl } from '../pegawai/pegawai-photo';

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
    const sekolah = { ...cleanProfile.sekolah };
    delete (sekolah as Partial<typeof sekolah>).access_token;
    delete (sekolah as Partial<typeof sekolah>).refresh_token;
    delete (sekolah as Partial<typeof sekolah>).telegram_bot_token;
    delete (sekolah as Partial<typeof sekolah>).telegram_chat_id;
    delete (sekolah as Partial<typeof sekolah>).jwt_secret_sekolah;
    delete (sekolah as Partial<typeof sekolah>).jwt_secret_expires_sekolah;
    delete (sekolah as Partial<typeof sekolah>).jwt_refresh_secret_sekolah;
    delete (sekolah as Partial<typeof sekolah>)
      .jwt_refresh_secret_expires_sekolah;

    return {
      ...cleanProfile,
      photo: toPegawaiPhotoUrl(pegawai.sekolah_id, pegawai.photo),
      sekolah,
    };
  }
}
