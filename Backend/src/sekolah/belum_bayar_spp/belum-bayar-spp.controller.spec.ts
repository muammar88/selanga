import { Test, TestingModule } from '@nestjs/testing';
import { BelumBayarSppController } from './belum-bayar-spp.controller';
import { BelumBayarSppService } from './belum-bayar-spp.service';
import { CreatePaymentSppDto } from './dto/create.dto';

import { PrismaService } from 'src/prisma/prisma.service';

const mockBelumBayarSppService = {
  findAll: jest.fn(),
  payment: jest.fn(),
};

describe('BelumBayarSppController', () => {
  let controller: BelumBayarSppController;
  let service: typeof mockBelumBayarSppService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BelumBayarSppController],
      providers: [
        {
          provide: BelumBayarSppService,
          useValue: mockBelumBayarSppService,
        },
        {
          provide: PrismaService,
          useValue: {},
        },
      ],
    }).compile();

    controller = await module.resolve<BelumBayarSppController>(
      BelumBayarSppController,
    );
    service = await module.resolve(BelumBayarSppService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should call service.findAll with correct params', async () => {
      const sekolah_id = 1;
      const search = 'Budi';
      const cursor = '5';
      const limit = '10';
      const expectedResult = { data: { list: [], last_id: null } };

      service.findAll.mockResolvedValue(expectedResult);

      const result = await controller.findAll(
        sekolah_id,
        search,
        cursor,
        limit,
      );

      expect(result).toEqual(expectedResult);
      expect(service.findAll).toHaveBeenCalledWith(
        sekolah_id,
        search,
        5,
        10,
        undefined,
      );
    });
  });

  describe('payment', () => {
    it('should call service.payment with parsed pegawai_id', async () => {
      const sekolah_id = 1;
      const mockReq = { user: { id: 99 } }; // pegawai_id = 99
      const dto: CreatePaymentSppDto = {
        siswa_id: 1,
        spp_siswa_ids: [1, 2],
        amount_paid: 200,
        payer_name: 'Bapak',
      };

      const expectedResult = { message: 'Success' };
      service.payment.mockResolvedValue(expectedResult);

      const result = await controller.payment(sekolah_id, mockReq, dto);

      expect(result).toEqual(expectedResult);
      expect(service.payment).toHaveBeenCalledWith(sekolah_id, 99, dto);
    });
  });
});
