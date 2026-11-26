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
  siswa: {
    findMany: jest.fn(),
  },
  sekolah: {
    findUnique: jest.fn(),
  },
  sppSiswa: {
    findMany: jest.fn(),
    updateMany: jest.fn(),
  },
  sppIntallmentInfo: {
    create: jest.fn(),
    findFirst: jest.fn(),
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

  describe('findSiswaByNis', () => {
    it('should find one exact NIS in the active school and return chronological bills', async () => {
      const siswa = {
        id: 7,
        name: 'Siswa Uji',
        nis: '00123',
        photo: '/public/sekolah/3/siswa/siswa.webp',
        kelas: { name: 'X IPA' },
      };
      prisma.siswa.findMany.mockResolvedValue([siswa]);
      prisma.sppSiswa.findMany.mockResolvedValue([
        {
          id: 2,
          siswa_id: 7,
          billing_month: 'Maret',
          billing_year: '2026',
          amount_billed: 200,
        },
        {
          id: 1,
          siswa_id: 7,
          billing_month: 'Januari',
          billing_year: '2026',
          amount_billed: 100,
        },
      ]);

      const result = await service.findSiswaByNis(3, '  00123  ');

      expect(prisma.siswa.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { sekolah_id: 3, nis: '00123' },
          select: expect.objectContaining({ photo: true }),
          take: 2,
        }),
      );
      expect(result.data.siswa).toEqual(siswa);
      expect(result.data.list.map((bill) => bill.id)).toEqual([1, 2]);
    });

    it('should reject an empty NIS', async () => {
      await expect(service.findSiswaByNis(3, '   ')).rejects.toThrow(
        BadRequestException,
      );
      expect(prisma.siswa.findMany).not.toHaveBeenCalled();
    });

    it('should reject a duplicate NIS instead of selecting the first student', async () => {
      prisma.siswa.findMany.mockResolvedValue([
        { id: 1, name: 'Siswa A', nis: '00123', kelas: null },
        { id: 2, name: 'Siswa B', nis: '00123', kelas: null },
      ]);

      await expect(service.findSiswaByNis(3, '00123')).rejects.toThrow(
        ConflictException,
      );
      expect(prisma.sppSiswa.findMany).not.toHaveBeenCalled();
    });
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

  describe('findOneTransaction', () => {
    it('should scope the invoice to the school and include receipt identities', async () => {
      prisma.sppIntallmentInfo.findFirst.mockResolvedValue({
        id: 8,
        installment_number: 'INV-8',
        description: 'SPP',
        created_at: new Date('2026-01-01T00:00:00.000Z'),
        sppPayment: [
          {
            payer_name: 'Siswa Uji',
            payment_method: 'cash',
            note: null,
            amount_paid: 300,
            change_amount: 0,
            paid_at: new Date('2026-01-01T00:00:00.000Z'),
            receiver: { name: 'Petugas' },
            spp_siswa: {
              billing_month: 'Maret',
              billing_year: '2026',
              amount_billed: 200,
              siswa: {
                name: 'Siswa Uji',
                nis: '00123',
                kelas: { name: 'X IPA' },
              },
            },
          },
          {
            payer_name: 'Siswa Uji',
            payment_method: 'cash',
            note: null,
            amount_paid: 0,
            change_amount: 0,
            paid_at: new Date('2026-01-01T00:00:00.000Z'),
            receiver: { name: 'Petugas' },
            spp_siswa: {
              billing_month: 'Januari',
              billing_year: '2026',
              amount_billed: 100,
              siswa: {
                name: 'Siswa Uji',
                nis: '00123',
                kelas: { name: 'X IPA' },
              },
            },
          },
        ],
      });
      prisma.sekolah.findUnique.mockResolvedValue({
        name: 'Sekolah Uji',
        alamat: 'Jalan Uji',
        kabupaten_kota: 'Kota Uji',
      });

      const result = await service.findOneTransaction(3, 8);

      expect(prisma.sppIntallmentInfo.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 8, sekolah_id: 3 },
        }),
      );
      expect(result.data.sekolah?.name).toBe('Sekolah Uji');
      expect(result.data.siswa?.kelas?.name).toBe('X IPA');
      expect(result.data.months.map((month) => month.billing_month)).toEqual([
        'Januari',
        'Maret',
      ]);
    });

    it('should not read a receipt from another school', async () => {
      prisma.sppIntallmentInfo.findFirst.mockResolvedValue(null);

      await expect(service.findOneTransaction(3, 8)).rejects.toThrow(
        NotFoundException,
      );
      expect(prisma.sppIntallmentInfo.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 8, sekolah_id: 3 },
        }),
      );
      expect(prisma.sekolah.findUnique).not.toHaveBeenCalled();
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
        invoice_id: 99,
        invoice_number: 'INV-123',
        total_billed: 500_000,
        amount_paid: 500_000,
        change_amount: 0,
      });
      expect(prisma.sppSiswa.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: { in: [1] },
            sekolah_id,
            siswa_id: 1,
          }),
        }),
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

    it('should reject a lower current bill total when exact cash is required', async () => {
      prisma.sppSiswa.findMany.mockResolvedValue([
        { id: 1, amount_billed: 250_000, amount_paid: 0, paid_at: null },
      ]);

      await expect(
        service.payment(sekolah_id, pegawai_id, {
          ...baseDto,
          amount_paid: 300_000,
          exact_cash_payment: true,
        }),
      ).rejects.toThrow(ConflictException);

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

    it('should reject duplicate bill ids defensively', async () => {
      await expect(
        service.payment(sekolah_id, pegawai_id, {
          ...baseDto,
          spp_siswa_ids: [1, 1],
        }),
      ).rejects.toThrow(BadRequestException);

      expect(prisma.sppSiswa.findMany).not.toHaveBeenCalled();
      expect(prisma.sppIntallmentInfo.create).not.toHaveBeenCalled();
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
