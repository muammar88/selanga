import { ForbiddenException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  isKepalaSekolahPosition,
  MobileReportAccessService,
  normalizeMobilePositionName,
} from './mobile-report-access.service';

describe('MobileReportAccessService', () => {
  const identity = {
    pegawai_id: 7,
    sekolah_id: 10,
    sekolah_uuid: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  };
  const prisma = {
    pegawai: { findFirst: jest.fn() },
  };
  let service: MobileReportAccessService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new MobileReportAccessService(prisma as unknown as PrismaService);
  });

  it('normalizes the exact database position without substring matching', () => {
    expect(normalizeMobilePositionName('  KEPALA   Sekolah  ')).toBe(
      'kepala sekolah',
    );
    expect(isKepalaSekolahPosition('Kepala Sekolah')).toBe(true);
    expect(isKepalaSekolahPosition('Wakil Kepala Sekolah')).toBe(false);
    expect(isKepalaSekolahPosition('Kepala')).toBe(false);
    expect(isKepalaSekolahPosition(null)).toBe(false);
  });

  it('reads a fresh active employee and position in the same tenant', async () => {
    prisma.pegawai.findFirst.mockResolvedValue({
      jabatanSekolah: { name: 'Kepala Sekolah' },
    });

    await expect(service.canViewReports(identity)).resolves.toBe(true);
    expect(prisma.pegawai.findFirst).toHaveBeenCalledWith({
      where: {
        id: 7,
        sekolah_id: 10,
        status_aktif: 'aktif',
        sekolah: { uuid: identity.sekolah_uuid },
        jabatanSekolah: { sekolah_id: 10 },
      },
      select: {
        jabatanSekolah: { select: { name: true } },
      },
    });
  });

  it('denies unknown, inactive, or cross-school position records', async () => {
    prisma.pegawai.findFirst.mockResolvedValue(null);
    await expect(service.canViewReports(identity)).resolves.toBe(false);
    await expect(service.assertCanViewReports(identity)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });
});
