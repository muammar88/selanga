import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { toPegawaiPhotoUrl } from 'src/sekolah/pegawai/pegawai-photo';

export interface MobileProfileIdentity {
  pegawai_id?: number;
  sekolah_id?: number;
  sekolah_uuid?: string;
}

@Injectable()
export class MobileProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(identity: MobileProfileIdentity) {
    const pegawaiId = identity?.pegawai_id;
    const sekolahId = identity?.sekolah_id;
    const sekolahUuid = identity?.sekolah_uuid;

    if (
      pegawaiId === undefined ||
      sekolahId === undefined ||
      !Number.isInteger(pegawaiId) ||
      !Number.isInteger(sekolahId) ||
      !sekolahUuid
    ) {
      throw new UnauthorizedException('Sesi mobile tidak valid');
    }

    const pegawai = await this.prisma.pegawai.findFirst({
      where: {
        id: pegawaiId,
        sekolah_id: sekolahId,
        sekolah: { uuid: sekolahUuid },
      },
      select: {
        id: true,
        uuid: true,
        name: true,
        username: true,
        nip: true,
        photo: true,
        gender: true,
        status_pegawai: true,
        status_aktif: true,
        updated_at: true,
        jabatanSekolah: {
          select: { id: true, name: true },
        },
        sekolah: {
          select: { uuid: true, name: true },
        },
      },
    });

    if (!pegawai) {
      throw new NotFoundException('Profil pegawai tidak ditemukan');
    }

    return {
      id: pegawai.id,
      uuid: pegawai.uuid,
      name: pegawai.name,
      username: pegawai.username,
      nip: pegawai.nip,
      photo_url: toPegawaiPhotoUrl(sekolahId, pegawai.photo),
      jabatan: pegawai.jabatanSekolah
        ? {
            id: pegawai.jabatanSekolah.id,
            name: pegawai.jabatanSekolah.name,
          }
        : null,
      gender: pegawai.gender,
      status_pegawai: pegawai.status_pegawai,
      status_aktif: pegawai.status_aktif,
      email: null,
      phone: null,
      school: {
        uuid: pegawai.sekolah.uuid,
        name: pegawai.sekolah.name,
      },
      updated_at: pegawai.updated_at.toISOString(),
    };
  }
}
