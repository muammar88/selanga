import {
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import {
  createPrismaMock,
  MockPrismaService,
} from 'src/prisma/prisma.mock';
import { PrismaService } from 'src/prisma/prisma.service';
import { StrukturOrganisasiService } from './struktur-organisasi.service';

describe('StrukturOrganisasiService tenant isolation', () => {
  let service: StrukturOrganisasiService;
  let prisma: MockPrismaService;

  beforeEach(async () => {
    prisma = createPrismaMock();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StrukturOrganisasiService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get(StrukturOrganisasiService);
  });

  it('scopes detail lookup to the authenticated school', async () => {
    prisma.strukturOrganisasi.findFirst.mockResolvedValue({
      id: 8,
      sekolah_id: 2,
      title: 'Kepala Sekolah',
      pegawai: null,
      parent: null,
    } as any);

    const result = await service.findOne(8, 2);

    expect(result.id).toBe(8);
    expect(prisma.strukturOrganisasi.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 8, sekolah_id: 2 },
      }),
    );
  });

  it('does not expose another school record through the resource ID', async () => {
    prisma.strukturOrganisasi.findFirst.mockResolvedValue(null);

    await expect(service.findOne(8, 1)).rejects.toThrow(NotFoundException);
  });

  it('rejects a pegawai relation owned by another school', async () => {
    prisma.pegawai.findFirst.mockResolvedValue(null);

    await expect(
      service.create(1, {
        title: 'Wakil Kepala',
        pegawai_id: 99,
      } as any),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.pegawai.findFirst).toHaveBeenCalledWith({
      where: { id: 99, sekolah_id: 1 },
      select: { id: true },
    });
    expect(prisma.strukturOrganisasi.create).not.toHaveBeenCalled();
  });

  it('rejects a parent relation owned by another school', async () => {
    prisma.strukturOrganisasi.findFirst.mockResolvedValue(null);

    await expect(
      service.update(
        {
          id: 10,
          sekolah_id: 1,
          title: 'Sekretaris',
        } as any,
        { parent_id: 88 },
      ),
    ).rejects.toThrow(BadRequestException);
    expect(prisma.strukturOrganisasi.update).not.toHaveBeenCalled();
  });
});
