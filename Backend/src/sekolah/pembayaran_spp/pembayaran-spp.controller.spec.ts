import { REQUEST } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreatePaymentSppDto } from './dto/create.dto';
import { PembayaranSppController } from './pembayaran-spp.controller';
import { PembayaranSppService } from './pembayaran-spp.service';

describe('PembayaranSppController', () => {
  let controller: PembayaranSppController;
  let service: PembayaranSppService;

  const mockService = {
    payment: jest.fn(),
    findSiswaByNis: jest.fn(),
    findTodayTransactions: jest.fn(),
    findOneTransaction: jest.fn(),
  };

  const mockPrismaService = {
    pegawai: { findFirst: jest.fn(), findUnique: jest.fn() },
    siswa: { findUnique: jest.fn() },
    sppSiswa: { findMany: jest.fn() },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PembayaranSppController],
      providers: [
        {
          provide: PembayaranSppService,
          useValue: mockService,
        },
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
        {
          provide: REQUEST,
          useValue: { user: { id: 2, sekolah_id: 1, role: 'pegawai' } },
        },
      ],
    }).compile();

    controller = await module.resolve<PembayaranSppController>(
      PembayaranSppController,
    );
    service = module.get<PembayaranSppService>(PembayaranSppService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findSiswaByNis', () => {
    it('should keep the NIS string and use the school from the session', async () => {
      const expectedResult = { data: { siswa: { id: 1 } } };
      mockService.findSiswaByNis.mockResolvedValue(expectedResult);

      const result = await controller.findSiswaByNis(1, '00123');

      expect(result).toEqual(expectedResult);
      expect(service.findSiswaByNis).toHaveBeenCalledWith(1, '00123');
    });
  });

  describe('findTodayTransactions', () => {
    it('should call service.findTodayTransactions with correct params', async () => {
      const sekolah_id = 1;
      const search = 'budi';
      const expectedResult = { data: [] };

      mockService.findTodayTransactions.mockResolvedValue(expectedResult);

      const result = await controller.findTodayTransactions(sekolah_id, search);

      expect(result).toEqual(expectedResult);
      expect(service.findTodayTransactions).toHaveBeenCalledWith(
        sekolah_id,
        search,
      );
    });
  });

  describe('payment', () => {
    it('should call service.payment with correct params', async () => {
      const sekolah_id = 1;
      const pegawai_id = 2;
      const dto: CreatePaymentSppDto = {
        siswa_id: 1,
        spp_siswa_ids: [1, 2],
        amount_paid: 200,
        payer_name: 'Bapak',
        payment_method: 'cash',
      };
      const expectedResult = { message: 'Success' };

      mockService.payment.mockResolvedValue(expectedResult);

      const req = { user: { pegawai_id } };
      const result = await controller.payment(
        sekolah_id,
        'uuid-sekolah-test',
        req,
        dto,
      );

      expect(result).toEqual(expectedResult);
      expect(service.payment).toHaveBeenCalledWith(
        sekolah_id,
        pegawai_id,
        dto,
        'uuid-sekolah-test',
      );
    });
  });

  describe('findOneTransaction', () => {
    it('should call service.findOneTransaction with correct params', async () => {
      const sekolah_id = 1;
      const id = 12;
      const expectedResult = { data: {} };

      mockService.findOneTransaction.mockResolvedValue(expectedResult);

      const result = await controller.getDetailTransaction(sekolah_id, id);

      expect(result).toEqual(expectedResult);
      expect(service.findOneTransaction).toHaveBeenCalledWith(sekolah_id, id);
    });
  });
});
