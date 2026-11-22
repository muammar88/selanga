import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { MobileReportAccessService } from '../laporan/mobile-report-access.service';
import { MobileProfileService } from './mobile-profile.service';

describe('MobileProfileService', () => {
  let service: MobileProfileService;
  const prisma = {
    pegawai: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
  };
  const reportAccess = {
    canViewReports: jest.fn(),
  };
  const safeRecord = {
    id: 7,
    uuid: 'employee-uuid',
    name: 'Nama Pegawai',
    username: 'pegawai',
    nip: null,
    photo: '/public/sekolah/10/pegawai/profile.webp',
    gender: 'perempuan',
    status_pegawai: 'honorer',
    status_aktif: 'aktif',
    updated_at: new Date('2026-11-21T00:00:00.000Z'),
    jabatanSekolah: { id: 3, name: 'Guru' },
    sekolah: { uuid: 'school-uuid', name: 'Sekolah Uji' },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    reportAccess.canViewReports.mockResolvedValue(false);
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MobileProfileService,
        { provide: PrismaService, useValue: prisma },
        { provide: MobileReportAccessService, useValue: reportAccess },
      ],
    }).compile();
    service = module.get(MobileProfileService);
  });

  it('selects only safe fields and maps missing contact data to null', async () => {
    prisma.pegawai.findFirst.mockResolvedValue({
      ...safeRecord,
      name: null,
    });

    const result = await service.getProfile({
      pegawai_id: 7,
      sekolah_id: 10,
      sekolah_uuid: 'school-uuid',
    });

    expect(result.name).toBeNull();
    expect(result.nip).toBeNull();
    expect(result.email).toBeNull();
    expect(result.phone).toBeNull();
    expect(result.can_view_reports).toBe(false);
    expect(result.photo_url).toBe('/public/sekolah/10/pegawai/profile.webp');
    expect(result).not.toHaveProperty('password');
    expect(result).not.toHaveProperty('refresh_token');
    const query = prisma.pegawai.findFirst.mock.calls[0][0];
    expect(query.select).not.toHaveProperty('password');
    expect(query.select).not.toHaveProperty('refresh_token');
    expect(query.select.sekolah.select).toEqual({
      uuid: true,
      name: true,
    });
  });

  it('does not return a profile from another session tenant', async () => {
    prisma.pegawai.findFirst.mockResolvedValue(null);

    await expect(
      service.getProfile({
        pegawai_id: 7,
        sekolah_id: 10,
        sekolah_uuid: 'school-uuid',
      }),
    ).rejects.toThrow(NotFoundException);

    expect(prisma.pegawai.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: 7,
          sekolah_id: 10,
          sekolah: { uuid: 'school-uuid' },
        }),
      }),
    );
  });

  it('updates only allowed draft fields inside the authenticated tenant', async () => {
    prisma.pegawai.update.mockResolvedValue({
      ...safeRecord,
      name: 'Nama Baru',
      gender: 'laki_laki',
    });

    const result = await service.updateProfile(
      {
        pegawai_id: 7,
        sekolah_id: 10,
        sekolah_uuid: 'school-uuid',
      },
      { name: '  Nama Baru  ', gender: 'laki_laki' },
    );

    expect(result.name).toBe('Nama Baru');
    expect(result.gender).toBe('laki_laki');
    expect(result.email).toBeNull();
    expect(result.phone).toBeNull();
    expect(prisma.pegawai.update).toHaveBeenCalledWith({
      where: {
        id: 7,
        sekolah_id: 10,
        status_aktif: 'aktif',
        sekolah: { uuid: 'school-uuid' },
      },
      data: {
        name: 'Nama Baru',
        gender: 'laki_laki',
      },
      select: expect.objectContaining({
        id: true,
        name: true,
        gender: true,
        sekolah: {
          select: { uuid: true, name: true },
        },
      }),
    });
    const query = prisma.pegawai.update.mock.calls[0][0];
    expect(query.select).not.toHaveProperty('password');
    expect(query.select).not.toHaveProperty('refresh_token');
  });

  it('preserves omitted fields in a partial update', async () => {
    prisma.pegawai.update.mockResolvedValue({
      ...safeRecord,
      gender: 'laki_laki',
    });

    await service.updateProfile(
      {
        pegawai_id: 7,
        sekolah_id: 10,
        sekolah_uuid: 'school-uuid',
      },
      { gender: 'laki_laki' },
    );

    expect(prisma.pegawai.update.mock.calls[0][0].data).toEqual({
      gender: 'laki_laki',
    });
  });

  it('returns the shared report capability from the backend decision', async () => {
    prisma.pegawai.findFirst.mockResolvedValue(safeRecord);
    reportAccess.canViewReports.mockResolvedValue(true);

    const result = await service.getProfile({
      pegawai_id: 7,
      sekolah_id: 10,
      sekolah_uuid: 'school-uuid',
    });

    expect(result.can_view_reports).toBe(true);
    expect(reportAccess.canViewReports).toHaveBeenCalledWith({
      pegawai_id: 7,
      sekolah_id: 10,
      sekolah_uuid: 'school-uuid',
    });
  });

  it('rejects an empty or invalid update before touching the database', async () => {
    const identity = {
      pegawai_id: 7,
      sekolah_id: 10,
      sekolah_uuid: 'school-uuid',
    };

    await expect(service.updateProfile(identity, {})).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(
      service.updateProfile(identity, { name: '   ' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.updateProfile(identity, {
        gender: 'bukan_enum' as never,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.pegawai.update).not.toHaveBeenCalled();
  });

  it('returns not found when the scoped update target does not exist', async () => {
    prisma.pegawai.update.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Record not found', {
        code: 'P2025',
        clientVersion: 'test',
      }),
    );

    await expect(
      service.updateProfile(
        {
          pegawai_id: 7,
          sekolah_id: 10,
          sekolah_uuid: 'school-uuid',
        },
        { name: 'Nama Baru' },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('does not expose database error details', async () => {
    prisma.pegawai.update.mockRejectedValue(
      new Error('password hash and internal SQL details'),
    );

    await expect(
      service.updateProfile(
        {
          pegawai_id: 7,
          sekolah_id: 10,
          sekolah_uuid: 'school-uuid',
        },
        { name: 'Nama Baru' },
      ),
    ).rejects.toThrow(
      new InternalServerErrorException(
        'Profil belum dapat diperbarui. Silakan coba lagi.',
      ),
    );
  });
});
