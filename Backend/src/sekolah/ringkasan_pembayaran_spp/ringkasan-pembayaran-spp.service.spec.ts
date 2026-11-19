import { Test, TestingModule } from '@nestjs/testing';
import { RingkasanPembayaranSppService } from './ringkasan-pembayaran-spp.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import { InternalServerErrorException } from '@nestjs/common';

describe('RingkasanPembayaranSppService', () => {
  let service: RingkasanPembayaranSppService;
  let prismaMock: MockPrismaService;

  beforeEach(async () => {
    prismaMock = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RingkasanPembayaranSppService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<RingkasanPembayaranSppService>(
      RingkasanPembayaranSppService,
    );
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getStats', () => {
    it('should return SPP statistics correctly', async () => {
      prismaMock.sppSiswa.aggregate.mockResolvedValue({
        _sum: {
          amount_billed: 1000000,
          amount_paid: 600000,
        },
      } as any);

      const result = await service.getStats(1);

      expect(result.data.total_billed).toBe(1000000);
      expect(result.data.total_paid).toBe(600000);
      expect(result.data.total_outstanding).toBe(400000);
    });

    it('should handle null sums gracefully', async () => {
      prismaMock.sppSiswa.aggregate.mockResolvedValue({
        _sum: {
          amount_billed: null,
          amount_paid: null,
        },
      } as any);

      const result = await service.getStats(1);

      expect(result.data.total_billed).toBe(0);
      expect(result.data.total_outstanding).toBe(0);
    });

    it('should throw InternalServerErrorException on error', async () => {
      prismaMock.sppSiswa.aggregate.mockRejectedValue(new Error('DB error'));
      await expect(service.getStats(1)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('getStudentRecap', () => {
    it('should return student SPP recap list', async () => {
      const mockStudents = [
        {
          id: 1,
          name: 'Siswa A',
          nis: '123',
          kelas: { name: '10A' },
          sppSiswa: [
            {
              amount_billed: 500000,
              amount_paid: 500000,
              paid_at: new Date('2025-01-10'),
            },
            {
              amount_billed: 500000,
              amount_paid: 100000,
              paid_at: new Date('2025-02-10'),
            },
          ],
        },
      ];

      prismaMock.siswa.findMany.mockResolvedValue(mockStudents as any);

      const result = await service.getStudentRecap(1, 'Siswa', 0, 10);

      expect(result.data.list.length).toBe(1);
      const firstStudent = result.data.list[0];
      expect(firstStudent.total_billed).toBe(1000000);
      expect(firstStudent.total_paid).toBe(600000);
      expect(firstStudent.total_outstanding).toBe(400000);
      expect(firstStudent.status).toBe('INSTALLMENT');
    });

    it('should handle pagination cursor', async () => {
      const mockStudents = [
        { id: 2, sppSiswa: [] },
        { id: 1, sppSiswa: [] },
      ];
      prismaMock.siswa.findMany.mockResolvedValue(mockStudents as any);

      const result = await service.getStudentRecap(1, '', undefined, 1);

      // With limit=1, 2 items returned: pop the extra, keep item[0] (id:2), last_id = 2
      expect(result.data.list.length).toBe(1);
      expect(result.data.last_id).toBe(2);
    });

    it('should throw InternalServerErrorException on error', async () => {
      prismaMock.siswa.findMany.mockRejectedValue(new Error('DB error'));
      await expect(service.getStudentRecap(1)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('getIncomeReport', () => {
    it('should return income report', async () => {
      const mockPayments = [
        {
          id: 1,
          amount_paid: 500000,
          change_amount: 0,
          paid_at: new Date('2025-01-15'),
          payment_method: 'cash',
          note: 'Lunas Januari',
          spp_siswa: { siswa: { name: 'Siswa A', nis: '123' } },
          receiver: { name: 'Admin 1' },
        },
      ];

      prismaMock.sppPayment.findMany.mockResolvedValue(mockPayments as any);

      const result = await service.getIncomeReport(
        1,
        '2025-01-01',
        '2025-01-31',
      );

      expect(result.data.total_income).toBe(500000);
      expect(result.data.payments.length).toBe(1);
      expect(result.data.payments[0].siswa_name).toBe('Siswa A');
    });

    it('should report net income and preserve gross amount in transaction detail', async () => {
      const mockPayments = [
        {
          id: 1,
          amount_paid: 1_200_000,
          change_amount: 200_000,
          paid_at: new Date('2025-02-01'),
          payment_method: 'cash',
          note: 'Dua bulan',
          spp_siswa: { siswa: { name: 'Siswa A', nis: '123' } },
          receiver: { name: 'Admin 1' },
        },
        {
          id: 2,
          amount_paid: 0,
          change_amount: 0,
          paid_at: new Date('2025-02-01'),
          payment_method: 'cash',
          note: 'Dua bulan',
          spp_siswa: { siswa: { name: 'Siswa A', nis: '123' } },
          receiver: { name: 'Admin 1' },
        },
      ];

      prismaMock.sppPayment.findMany.mockResolvedValue(mockPayments as any);

      const result = await service.getIncomeReport(
        7,
        '2025-02-01',
        '2025-02-28',
      );

      expect(result.data.total_income).toBe(1_000_000);
      expect(result.data.payments[0].amount_paid).toBe(1_200_000);
      expect(prismaMock.sppPayment.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            sekolah_id: 7,
            paid_at: {
              gte: new Date('2025-02-01'),
              lte: new Date('2025-02-28'),
            },
          },
        }),
      );
    });

    it('should return zero for an empty report', async () => {
      prismaMock.sppPayment.findMany.mockResolvedValue([]);

      const result = await service.getIncomeReport(1);

      expect(result.data.total_income).toBe(0);
      expect(result.data.payments).toEqual([]);
    });

    it('should throw InternalServerErrorException on error', async () => {
      prismaMock.sppPayment.findMany.mockRejectedValue(new Error('DB error'));
      await expect(service.getIncomeReport(1)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });
});
