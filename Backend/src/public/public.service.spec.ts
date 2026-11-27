import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { PublicService } from './public.service';

describe('PublicService', () => {
  let service: PublicService;
  let prisma: PrismaService;

  const mockPrismaService = {
    sekolah: {
      findUnique: jest.fn(),
    },
    siswa: {
      count: jest.fn(),
    },
    pegawai: {
      count: jest.fn(),
    },
    berita: {
      findMany: jest.fn(),
    },
    agenda: {
      findMany: jest.fn(),
    },
    gallery: {
      findMany: jest.fn(),
    },
    pengumuman: {
      findMany: jest.fn(),
    },
    ppdb: {
      findFirst: jest.fn(),
    },
    ekstrakurikuler: {
      findMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PublicService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<PublicService>(PublicService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getLandingDataByUuid', () => {
    const uuid = 'test-uuid';
    const mockSekolah = {
      id: 1,
      uuid,
      name: 'Test School',
      logo: 'logo.png',
      icon: 'icon.ico',
      alamat: 'Jl. Test No. 1',
      description: 'A test school',
      kabupaten_kota: 'Test City',
      meta: {
        prestasi: [{}, {}],
        ekstrakurikuler: [{}, {}, {}],
      },
    };

    it('should throw NotFoundException if sekolah is not found', async () => {
      mockPrismaService.sekolah.findUnique.mockResolvedValue(null);

      await expect(service.getLandingDataByUuid(uuid)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should return complete landing data if sekolah exists', async () => {
      mockPrismaService.sekolah.findUnique.mockResolvedValue(mockSekolah);
      mockPrismaService.siswa.count.mockResolvedValue(100);
      mockPrismaService.pegawai.count.mockResolvedValue(20);
      mockPrismaService.berita.findMany.mockResolvedValue([]);
      mockPrismaService.agenda.findMany.mockResolvedValue([]);
      mockPrismaService.gallery.findMany.mockResolvedValue([]);
      mockPrismaService.pengumuman.findMany.mockResolvedValue([]);
      mockPrismaService.ppdb.findFirst.mockResolvedValue(null);
      mockPrismaService.ekstrakurikuler.findMany.mockResolvedValue([]);

      const result = await service.getLandingDataByUuid(uuid);

      expect(result).toMatchObject({
        sekolah: {
          name: mockSekolah.name,
          logo: mockSekolah.logo,
          icon: mockSekolah.icon,
          alamat: mockSekolah.alamat,
          description: mockSekolah.description,
          kabupaten_kota: mockSekolah.kabupaten_kota,
          meta: mockSekolah.meta,
        },
        statistik: {
          total_siswa: 100,
          total_pegawai: 20,
          total_prestasi: 2,
          total_ekstrakurikuler: 0,
        },
        berita: [],
        agenda: [],
        gallery: [],
        pengumuman: [],
      });

      expect(prisma.sekolah.findUnique).toHaveBeenCalledWith({
        where: { uuid },
        include: { site: true },
      });
    });

    it('should handle empty meta correctly', async () => {
      const sekolahNoMeta = { ...mockSekolah, meta: null };
      mockPrismaService.sekolah.findUnique.mockResolvedValue(sekolahNoMeta);
      mockPrismaService.siswa.count.mockResolvedValue(0);
      mockPrismaService.pegawai.count.mockResolvedValue(0);
      mockPrismaService.berita.findMany.mockResolvedValue([]);
      mockPrismaService.agenda.findMany.mockResolvedValue([]);
      mockPrismaService.gallery.findMany.mockResolvedValue([]);
      mockPrismaService.pengumuman.findMany.mockResolvedValue([]);
      mockPrismaService.ppdb.findFirst.mockResolvedValue(null);
      mockPrismaService.ekstrakurikuler.findMany.mockResolvedValue([]);

      const result = await service.getLandingDataByUuid(uuid);

      expect(result.statistik.total_prestasi).toBe(0);
      expect(result.statistik.total_ekstrakurikuler).toBe(0);
    });
  });
});
