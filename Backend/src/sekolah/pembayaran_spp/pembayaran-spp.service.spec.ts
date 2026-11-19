import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { PembayaranSppService } from './pembayaran-spp.service';

const mockPrismaService = {
  sppSiswa: {
    findMany: jest.fn(),
    updateMany: jest.fn(),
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
  $transaction: jest.fn(),
};

type UpdateManyCall = [
  {
    where: {
      id: number;
      sekolah_id: number;
      siswa_id: number;
      paid_at: null;
      amount_paid: number;
      amount_billed: number | null;
    };
    data: {
      amount_paid: number;
      paid_at: Date;
      installment_info_id: number;
    };
  },
];

type PaymentCreateCall = [
  {
    data: {
      spp_siswa_id: number;
      amount_paid: number;
      change_amount: number;
    };
  },
];

describe('PembayaranSppService', () => {
  let service: PembayaranSppService;
  let prisma: typeof mockPrismaService;

  beforeEach(async () => {
    mockPrismaService.$transaction.mockImplementation(
      (callback: (tx: typeof mockPrismaService) => unknown) =>
        callback(mockPrismaService),
    );

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PembayaranSppService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<PembayaranSppService>(PembayaranSppService);
    prisma = module.get<typeof mockPrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.resetAllMocks();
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
      prisma.sppIntallmentInfo.findMany.mockRejectedValue(
        new Error('DB Error'),
      );

      await expect(service.findTodayTransactions(1)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('payment', () => {
    const sekolah_id = 1;
    const pegawai_id = 2;
    const baseDto = {
      siswa_id: 1,
      spp_siswa_ids: [1],
      amount_paid: 500_000,
      payer_name: 'Bapak',
      payment_method: 'cash',
    };

    const arrangeSuccessfulWrites = () => {
      prisma.sppIntallmentInfo.create.mockResolvedValue({
        id: 99,
        installment_number: 'INV-123',
      });
      prisma.sppSiswa.updateMany.mockResolvedValue({ count: 1 });
      prisma.sppPayment.create
        .mockResolvedValueOnce({ id: 1 })
        .mockResolvedValueOnce({ id: 2 });
    };

    it('should settle a bill exactly and record no change', async () => {
      prisma.sppSiswa.findMany.mockResolvedValue([
        { id: 1, amount_billed: 500_000, amount_paid: 0, paid_at: null },
      ]);
      arrangeSuccessfulWrites();

      const result = await service.payment(sekolah_id, pegawai_id, baseDto);

      expect(result.data).toEqual({
        invoice_number: 'INV-123',
        total_billed: 500_000,
        amount_paid: 500_000,
        change_amount: 0,
      });
      expect(prisma.sppSiswa.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ orderBy: { id: 'asc' } }),
      );
      const [updateArgs] = prisma.sppSiswa.updateMany.mock
        .calls[0] as unknown as UpdateManyCall;
      expect(updateArgs.where).toEqual({
        id: 1,
        sekolah_id,
        siswa_id: 1,
        paid_at: null,
        amount_paid: 0,
        amount_billed: 500_000,
      });
      expect(updateArgs.data.amount_paid).toBe(500_000);
      expect(updateArgs.data.paid_at).toBeInstanceOf(Date);
      expect(updateArgs.data.installment_info_id).toBe(99);

      const [paymentArgs] = prisma.sppPayment.create.mock
        .calls[0] as unknown as PaymentCreateCall;
      expect(paymentArgs.data.amount_paid).toBe(500_000);
      expect(paymentArgs.data.change_amount).toBe(0);
    });

    it('should settle multiple months once and calculate change from physical cash', async () => {
      const dto = {
        ...baseDto,
        spp_siswa_ids: [1, 2],
        amount_paid: 1_200_000,
      };
      prisma.sppSiswa.findMany.mockResolvedValue([
        { id: 1, amount_billed: 500_000, amount_paid: 0, paid_at: null },
        { id: 2, amount_billed: 500_000, amount_paid: 0, paid_at: null },
      ]);
      arrangeSuccessfulWrites();

      const result = await service.payment(sekolah_id, pegawai_id, dto);

      expect(result.data.total_billed).toBe(1_000_000);
      expect(result.data.amount_paid).toBe(1_200_000);
      expect(result.data.change_amount).toBe(200_000);
      expect(prisma.sppSiswa.updateMany).toHaveBeenCalledTimes(2);
      const updateCalls = prisma.sppSiswa.updateMany.mock
        .calls as unknown as UpdateManyCall[];
      expect(updateCalls.map(([args]) => args.where.id)).toEqual([1, 2]);
      expect(prisma.sppPayment.create).toHaveBeenCalledTimes(2);
      const paymentCalls = prisma.sppPayment.create.mock
        .calls as unknown as PaymentCreateCall[];
      expect(paymentCalls[0][0].data.spp_siswa_id).toBe(1);
      expect(paymentCalls[0][0].data.amount_paid).toBe(1_200_000);
      expect(paymentCalls[0][0].data.change_amount).toBe(200_000);
      expect(paymentCalls[1][0].data.spp_siswa_id).toBe(2);
      expect(paymentCalls[1][0].data.amount_paid).toBe(0);
      expect(paymentCalls[1][0].data.change_amount).toBe(0);
    });

    it('should reject underpayment before creating any financial record', async () => {
      prisma.sppSiswa.findMany.mockResolvedValue([
        { id: 1, amount_billed: 500_000, amount_paid: 0, paid_at: null },
      ]);

      await expect(
        service.payment(sekolah_id, pegawai_id, {
          ...baseDto,
          amount_paid: 200_000,
        }),
      ).rejects.toThrow(BadRequestException);

      expect(prisma.sppIntallmentInfo.create).not.toHaveBeenCalled();
      expect(prisma.sppSiswa.updateMany).not.toHaveBeenCalled();
      expect(prisma.sppPayment.create).not.toHaveBeenCalled();
    });

    it('should reject bills that are not owned by the school and student', async () => {
      prisma.sppSiswa.findMany.mockResolvedValue([]);

      await expect(
        service.payment(sekolah_id, pegawai_id, baseDto),
      ).rejects.toThrow(NotFoundException);

      expect(prisma.sppIntallmentInfo.create).not.toHaveBeenCalled();
      expect(prisma.sppSiswa.updateMany).not.toHaveBeenCalled();
      expect(prisma.sppPayment.create).not.toHaveBeenCalled();
    });

    it('should reject an already paid bill without creating another record', async () => {
      prisma.sppSiswa.findMany.mockResolvedValue([
        {
          id: 1,
          amount_billed: 500_000,
          amount_paid: 500_000,
          paid_at: new Date(),
        },
      ]);

      await expect(
        service.payment(sekolah_id, pegawai_id, baseDto),
      ).rejects.toThrow(BadRequestException);

      expect(prisma.sppIntallmentInfo.create).not.toHaveBeenCalled();
      expect(prisma.sppSiswa.updateMany).not.toHaveBeenCalled();
      expect(prisma.sppPayment.create).not.toHaveBeenCalled();
    });

    it('should throw a conflict when the conditional update wins no row', async () => {
      prisma.sppSiswa.findMany.mockResolvedValue([
        { id: 1, amount_billed: 500_000, amount_paid: 0, paid_at: null },
      ]);
      prisma.sppIntallmentInfo.create.mockResolvedValue({
        id: 99,
        installment_number: 'INV-123',
      });
      prisma.sppSiswa.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.payment(sekolah_id, pegawai_id, baseDto),
      ).rejects.toThrow(ConflictException);

      expect(prisma.sppPayment.create).not.toHaveBeenCalled();
    });
  });
});
