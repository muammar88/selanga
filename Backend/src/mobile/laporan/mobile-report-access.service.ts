import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { StatusAktif } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';

export interface MobileReportIdentity {
  pegawai_id: number;
  sekolah_id: number;
  sekolah_uuid: string;
}

export const normalizeMobilePositionName = (name: string | null): string =>
  (name ?? '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('id-ID');

export const isKepalaSekolahPosition = (name: string | null): boolean =>
  normalizeMobilePositionName(name) === 'kepala sekolah';

@Injectable()
export class MobileReportAccessService {
  constructor(private readonly prisma: PrismaService) {}

  async canViewReports(identity: MobileReportIdentity): Promise<boolean> {
    this.assertIdentity(identity);

    const pegawai = await this.prisma.pegawai.findFirst({
      where: {
        id: identity.pegawai_id,
        sekolah_id: identity.sekolah_id,
        status_aktif: StatusAktif.aktif,
        sekolah: { uuid: identity.sekolah_uuid },
        jabatanSekolah: { sekolah_id: identity.sekolah_id },
      },
      select: {
        jabatanSekolah: {
          select: { name: true },
        },
      },
    });

    return isKepalaSekolahPosition(pegawai?.jabatanSekolah.name ?? null);
  }

  async assertCanViewReports(identity: MobileReportIdentity): Promise<void> {
    if (!(await this.canViewReports(identity))) {
      throw new ForbiddenException(
        'Laporan sekolah hanya tersedia untuk kepala sekolah aktif.',
      );
    }
  }

  private assertIdentity(identity: MobileReportIdentity): void {
    if (
      !identity ||
      !Number.isInteger(identity.pegawai_id) ||
      !Number.isInteger(identity.sekolah_id) ||
      !identity.sekolah_uuid
    ) {
      throw new UnauthorizedException('Sesi mobile tidak valid');
    }
  }
}
