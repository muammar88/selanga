import { InternalServerErrorException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { RiwayatPembayaranSppService } from './riwayat-pembayaran-spp.service';

const mockPrismaService = {
  sppSiswa: {
    findMany: jest.fn(),
  },
};

describe('RiwayatPembayaranSppService', () => {
  let service: RiwayatPembayaranSppService;
  let prisma: typeof mockPrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RiwayatPembayaranSppService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<RiwayatPembayaranSppService>(
      RiwayatPembayaranSppService,
    );
    prisma = module.get(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    const sekolah_id = 1;

    it('should return a list of SPP bills and last_id', async () => {
      const mockData = [
        {
          id: 10,
          amount_billed: 100,
          amount_paid: 100,
          billing_month: 'Jan',
          billing_year: '2024',
          paid_at: new Date(),
          siswa: { name: 'Siswa 1', nis: '123' },
          installment_info: null,
        },
        {
          id: 9,
          amount_billed: 100,
          amount_paid: 0,
          billing_month: 'Feb',
          billing_year: '2024',
          paid_at: null,
          siswa: { name: 'Siswa 1', nis: '123' },
          installment_info: null,
        },
      ];

      prisma.sppSiswa.findMany.mockResolvedValue(mockData);

      const result = await service.findAll(sekolah_id, undefined, undefined, 2);

      expect(result.data.list).toHaveLength(2);
      expect(result.data.last_id).toBeNull();
      expect(result.data.list[0].is_paid).toBe(true);
      expect(result.data.list[1].is_paid).toBe(false);
      expect(prisma.sppSiswa.findMany).toHaveBeenCalled();
    });

    it('should handle last_id when data exceeds limit', async () => {
      const limit = 2;
      const mockData = [
        {
          id: 10,
          amount_billed: 100,
          amount_paid: 100,
          billing_month: 'Jan',
          billing_year: '2024',
          paid_at: new Date(),
          siswa: { name: 'Siswa 1', nis: '123' },
          installment_info: null,
        },
        {
          id: 9,
          amount_billed: 100,
          amount_paid: 100,
          billing_month: 'Feb',
          billing_year: '2024',
          paid_at: new Date(),
          siswa: { name: 'Siswa 1', nis: '123' },
          installment_info: null,
        },
        {
          id: 8,
          amount_billed: 100,
          amount_paid: 0,
          billing_month: 'Mar',
          billing_year: '2024',
          paid_at: null,
          siswa: { name: 'Siswa 1', nis: '123' },
          installment_info: null,
        },
      ];

      prisma.sppSiswa.findMany.mockResolvedValue(mockData);

      const result = await service.findAll(
        sekolah_id,
        undefined,
        undefined,
        limit,
      );

      expect(result.data.list).toHaveLength(limit);
      expect(result.data.last_id).toBe(9); // ID of the last item in the returned list
      expect(prisma.sppSiswa.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          take: limit + 1,
        }),
      );
    });

    it('should handle search correctly', async () => {
      const search = 'Budi';
      prisma.sppSiswa.findMany.mockResolvedValue([]);

      await service.findAll(sekolah_id, search);

      expect(prisma.sppSiswa.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            siswa: {
              name: { contains: search, mode: 'insensitive' },
            },
          }),
        }),
      );
    });

    it('should throw InternalServerErrorException on database error', async () => {
      prisma.sppSiswa.findMany.mockRejectedValue(new Error('DB error'));

      await expect(service.findAll(sekolah_id)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });
});
