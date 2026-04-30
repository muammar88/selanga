import {
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { BelumBayarSppService } from './belum-bayar-spp.service';

const mockPrismaService = {
  sppSiswa: {
    findMany: jest.fn(),
    update: jest.fn(),
  },
  sppIntallmentInfo: {
    create: jest.fn(),
  },
  sppPayment: {
    create: jest.fn(),
  },
  $transaction: jest.fn((callback) => callback(mockPrismaService)),
};

describe('BelumBayarSppService', () => {
  let service: BelumBayarSppService;
  let prisma: typeof mockPrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BelumBayarSppService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = await module.resolve<BelumBayarSppService>(BelumBayarSppService);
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

    it('should query with paid_at: null to only get unpaid bills', async () => {
      const mockData = [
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

      expect(result.data.list).toHaveLength(1);
      expect(result.data.last_id).toBeNull();
      // Ensure the filter checks for unpaid only
      expect(prisma.sppSiswa.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            sekolah_id,
            paid_at: null,
          }),
        }),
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

    it('should throw NotFoundException if tagihan not found or incomplete', async () => {
      const mockTagihanList = [
        { id: 1, amount_billed: 100, amount_paid: 0, paid_at: null },
      ]; // Only 1 found instead of 2

      prisma.sppSiswa.findMany.mockResolvedValue(mockTagihanList);

      await expect(
        service.payment(sekolah_id, pegawai_id, dto),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw InternalServerErrorException if already paid', async () => {
      const mockTagihanList = [
        { id: 1, amount_billed: 100, amount_paid: 100, paid_at: new Date() },
        { id: 2, amount_billed: 100, amount_paid: 0, paid_at: null },
      ];

      prisma.sppSiswa.findMany.mockResolvedValue(mockTagihanList);

      await expect(
        service.payment(sekolah_id, pegawai_id, dto),
      ).rejects.toThrow(InternalServerErrorException);
    });

    it('should throw error if amount_paid is less than total_billed', async () => {
      const mockTagihanList = [
        { id: 1, amount_billed: 150, amount_paid: 0, paid_at: null },
        { id: 2, amount_billed: 100, amount_paid: 0, paid_at: null },
      ]; // Total is 250, but dto.amount_paid is 200

      prisma.sppSiswa.findMany.mockResolvedValue(mockTagihanList);

      await expect(
        service.payment(sekolah_id, pegawai_id, dto),
      ).rejects.toThrow(InternalServerErrorException);
    });
  });
});
