import { InternalServerErrorException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { RiwayatPembayaranSppService } from './riwayat-pembayaran-spp.service';

const mockPrismaService = {
  sppIntallmentInfo: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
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

    service = await module.resolve<RiwayatPembayaranSppService>(
      RiwayatPembayaranSppService,
    );
    prisma = await module.resolve(PrismaService);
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
          installment_number: 'INV-123',
          description: 'test',
          created_at: new Date(),
          sppPayment: [
            {
              payer_name: 'Bapak',
              amount_paid: 100,
              change_amount: 0,
              paid_at: new Date(),
              receiver: { name: 'Admin' },
              spp_siswa: {
                billing_month: 'Jan',
                billing_year: '2024',
                amount_billed: 100,
                siswa: { name: 'Siswa 1', nis: '123' },
              },
            },
          ],
        },
      ];

      prisma.sppIntallmentInfo.findMany.mockResolvedValue(mockData);

      const result = await service.findAll(sekolah_id, undefined, undefined, 2);

      expect(result.data.list).toHaveLength(1);
      expect(result.data.last_id).toBeNull();
      expect(prisma.sppIntallmentInfo.findMany).toHaveBeenCalled();
    });

    it('should handle last_id when data exceeds limit', async () => {
      const limit = 1;
      const mockData = [
        {
          id: 10,
          installment_number: 'INV-123',
          description: 'test',
          created_at: new Date(),
          sppPayment: [
            {
              payer_name: 'Bapak',
              amount_paid: 100,
              change_amount: 0,
              paid_at: new Date(),
              receiver: { name: 'Admin' },
              spp_siswa: {
                billing_month: 'Jan',
                billing_year: '2024',
                amount_billed: 100,
                siswa: { name: 'Siswa 1', nis: '123' },
              },
            },
          ],
        },
        {
          id: 9,
          installment_number: 'INV-124',
          description: 'test2',
          created_at: new Date(),
          sppPayment: [
            {
              payer_name: 'Bapak',
              amount_paid: 100,
              change_amount: 0,
              paid_at: new Date(),
              receiver: { name: 'Admin' },
              spp_siswa: {
                billing_month: 'Feb',
                billing_year: '2024',
                amount_billed: 100,
                siswa: { name: 'Siswa 1', nis: '123' },
              },
            },
          ],
        },
      ];

      prisma.sppIntallmentInfo.findMany.mockResolvedValue(mockData);

      const result = await service.findAll(
        sekolah_id,
        undefined,
        undefined,
        limit,
      );

      expect(result.data.list).toHaveLength(limit);
      expect(result.data.last_id).toBe(10);
      expect(prisma.sppIntallmentInfo.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          take: limit + 1,
        }),
      );
    });

    it('should throw InternalServerErrorException on database error', async () => {
      prisma.sppIntallmentInfo.findMany.mockRejectedValue(new Error('DB error'));

      await expect(service.findAll(sekolah_id)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });
});
