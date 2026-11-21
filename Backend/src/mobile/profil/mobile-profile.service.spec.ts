import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { MobileProfileService } from './mobile-profile.service';

describe('MobileProfileService', () => {
  let service: MobileProfileService;
  const prisma = {
    pegawai: {
      findFirst: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MobileProfileService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = module.get(MobileProfileService);
  });

  it('selects only safe fields and maps missing contact data to null', async () => {
    prisma.pegawai.findFirst.mockResolvedValue({
      id: 7,
      uuid: 'employee-uuid',
      name: null,
      username: 'pegawai',
      nip: null,
      photo: '/public/sekolah/10/pegawai/profile.webp',
      gender: 'perempuan',
      status_pegawai: 'honorer',
      status_aktif: 'aktif',
      updated_at: new Date('2026-11-21T00:00:00.000Z'),
      jabatanSekolah: { id: 3, name: 'Guru' },
      sekolah: { uuid: 'school-uuid', name: 'Sekolah Uji' },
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
    expect(result.photo_url).toBe('/public/sekolah/10/pegawai/profile.webp');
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
});
