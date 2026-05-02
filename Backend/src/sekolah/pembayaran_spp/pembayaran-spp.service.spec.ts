import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { PembayaranSppService } from './pembayaran-spp.service';

const mockPrismaService = {
  sppSiswa: {
    findMany: jest.fn(),
    update: jest.fn(),
  },
  sppIntallmentInfo: {
    create: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
  },
  sppPayment: {
    create: jest.fn(),
    findMany: jest.fn(),
  },
  $transaction: jest.fn((callback) => callback(mockPrismaService)),
};

describe('PembayaranSppService', () => {
  let service: PembayaranSppService;
  let prisma: typeof mockPrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PembayaranSppService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = await module.resolve<PembayaranSppService>(PembayaranSppService);
    prisma = await module.resolve(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findTodayTransactions', () => {
    it('should query transactions for today', async () => {
      const sekolah_id = 1;
      const mockInvoices = [
        {
          id: 1,
          installment_number: 'INV-123',
          description: 'test',
          created_at: new Date(),
          sppPayment: [
            {
              payer_name: 'Budi',
              amount_paid: 200,
              change_amount: 0,
              paid_at: new Date(),
              receiver: { name: 'Admin' },
              spp_siswa: {
                billing_month: 'Jan',
                billing_year: '2024',
                amount_billed: 200,
                siswa: { name: 'Budi Jr', nis: '321' },
              },
            },
          ],
        },
      ];

      prisma.sppIntallmentInfo.findMany.mockResolvedValue(mockInvoices);

      const result = await service.findTodayTransactions(sekolah_id, 'Budi');

      expect(result.data).toHaveLength(1);
      expect(result.data[0].invoice_number).toBe('INV-123');
      expect(prisma.sppIntallmentInfo.findMany).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException on database error', async () => {
      prisma.sppIntallmentInfo.findMany.mockRejectedValue(new Error('DB Error'));

      await expect(service.findTodayTransactions(1)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('payment', () => {
    const sekolah_id = 1;
    const pegawai_id = 2;
    const dto = {
      siswa_id: 1,
      spp_siswa_ids: [1, 2],
      amount_paid: 200,
      payer_name: 'Bapak',
      payment_method: 'cash',
    };

    it('should process payment successfully', async () => {
      const mockTagihanList = [
        { id: 1, amount_billed: 100, amount_paid: 0, paid_at: null },
        { id: 2, amount_billed: 100, amount_paid: 0, paid_at: null },
      ];

      prisma.sppSiswa.findMany.mockResolvedValue(mockTagihanList);
      prisma.sppIntallmentInfo.create.mockResolvedValue({
        id: 99,
        installment_number: 'INV-123',
      });
      prisma.sppSiswa.update.mockResolvedValue({});
      prisma.sppPayment.create.mockResolvedValue({ id: 1 });

      const result = await service.payment(sekolah_id, pegawai_id, dto);

      expect(result.message).toBe('Pembayaran berhasil diproses');
      expect(result.data.total_billed).toBe(200);
      expect(result.data.change_amount).toBe(0);
      expect(prisma.sppIntallmentInfo.create).toHaveBeenCalled();
      expect(prisma.sppSiswa.update).toHaveBeenCalledTimes(2);
      expect(prisma.sppPayment.create).toHaveBeenCalledTimes(2);
    });
  });
});
