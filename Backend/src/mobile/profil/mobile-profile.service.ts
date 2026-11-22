import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Gender, Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { toPegawaiPhotoUrl } from 'src/sekolah/pegawai/pegawai-photo';
import { MobileReportAccessService } from '../laporan/mobile-report-access.service';
import { UpdateMobileProfileDto } from './dto/update-mobile-profile.dto';

export interface MobileProfileIdentity {
  pegawai_id?: number;
  sekolah_id?: number;
  sekolah_uuid?: string;
}

const mobileProfileSelect = {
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
} satisfies Prisma.PegawaiSelect;

type MobileProfileRecord = Prisma.PegawaiGetPayload<{
  select: typeof mobileProfileSelect;
}>;

type MobileProfileScope = {
  pegawaiId: number;
  sekolahId: number;
  sekolahUuid: string;
};

@Injectable()
export class MobileProfileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly reportAccess: MobileReportAccessService,
  ) {}

  async getProfile(identity: MobileProfileIdentity) {
    const scope = this.readScope(identity);

    try {
      const pegawai = await this.prisma.pegawai.findFirst({
        where: {
          id: scope.pegawaiId,
          sekolah_id: scope.sekolahId,
          sekolah: { uuid: scope.sekolahUuid },
        },
        select: mobileProfileSelect,
      });

      if (!pegawai) {
        throw new NotFoundException('Profil pegawai tidak ditemukan');
      }

      return this.toProfile(
        pegawai,
        scope.sekolahId,
        await this.reportAccess.canViewReports({
          pegawai_id: scope.pegawaiId,
          sekolah_id: scope.sekolahId,
          sekolah_uuid: scope.sekolahUuid,
        }),
      );
    } catch (error) {
      this.throwSafeError(
        error,
        'Profil belum dapat dimuat. Silakan coba lagi.',
      );
    }
  }

  async updateProfile(
    identity: MobileProfileIdentity,
    update: UpdateMobileProfileDto,
  ) {
    const scope = this.readScope(identity);
    const data = this.toSafeUpdateData(update);

    try {
      const pegawai = await this.prisma.pegawai.update({
        where: {
          id: scope.pegawaiId,
          sekolah_id: scope.sekolahId,
          status_aktif: 'aktif',
          sekolah: { uuid: scope.sekolahUuid },
        },
        data,
        select: mobileProfileSelect,
      });

      return this.toProfile(
        pegawai,
        scope.sekolahId,
        await this.reportAccess.canViewReports({
          pegawai_id: scope.pegawaiId,
          sekolah_id: scope.sekolahId,
          sekolah_uuid: scope.sekolahUuid,
        }),
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Profil pegawai tidak ditemukan');
      }
      this.throwSafeError(
        error,
        'Profil belum dapat diperbarui. Silakan coba lagi.',
      );
    }
  }

  private readScope(identity: MobileProfileIdentity): MobileProfileScope {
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

    return { pegawaiId, sekolahId, sekolahUuid };
  }

  private toSafeUpdateData(
    update: UpdateMobileProfileDto,
  ): Prisma.PegawaiUpdateInput {
    if (!update || typeof update !== 'object') {
      throw new BadRequestException(
        'Kirim minimal satu field profil yang dapat diperbarui.',
      );
    }

    const data: Prisma.PegawaiUpdateInput = {};
    if (update.name !== undefined) {
      if (typeof update.name !== 'string') {
        throw new BadRequestException('Nama lengkap harus berupa teks.');
      }
      const name = update.name.trim();
      if (name.length === 0 || name.length > 150) {
        throw new BadRequestException(
          'Nama lengkap harus terdiri dari 1-150 karakter.',
        );
      }
      data.name = name;
    }

    if (update.gender !== undefined) {
      if (
        typeof update.gender !== 'string' ||
        !Object.values(Gender).includes(update.gender as Gender)
      ) {
        throw new BadRequestException('Jenis kelamin tidak valid.');
      }
      data.gender = update.gender;
    }

    if (Object.keys(data).length === 0) {
      throw new BadRequestException(
        'Kirim minimal satu field profil yang dapat diperbarui.',
      );
    }

    return data;
  }

  private toProfile(
    pegawai: MobileProfileRecord,
    sekolahId: number,
    canViewReports: boolean,
  ) {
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
      can_view_reports: canViewReports,
      email: null,
      phone: null,
      school: {
        uuid: pegawai.sekolah.uuid,
        name: pegawai.sekolah.name,
      },
      updated_at: pegawai.updated_at.toISOString(),
    };
  }

  private throwSafeError(error: unknown, message: string): never {
    if (error instanceof HttpException) throw error;
    throw new InternalServerErrorException(message);
  }
}
