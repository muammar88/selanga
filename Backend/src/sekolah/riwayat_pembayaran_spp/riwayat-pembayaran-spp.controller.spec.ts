import { Test, TestingModule } from '@nestjs/testing';
import { RiwayatPembayaranSppController } from './riwayat-pembayaran-spp.controller';
import { RiwayatPembayaranSppService } from './riwayat-pembayaran-spp.service';

const mockRiwayatPembayaranSppService = {
  findAll: jest.fn(),
};

describe('RiwayatPembayaranSppController', () => {
  let controller: RiwayatPembayaranSppController;
  let service: typeof mockRiwayatPembayaranSppService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RiwayatPembayaranSppController],
      providers: [
        {
          provide: RiwayatPembayaranSppService,
          useValue: mockRiwayatPembayaranSppService,
        },
      ],
    }).compile();

    controller = module.get<RiwayatPembayaranSppController>(
      RiwayatPembayaranSppController,
    );
    service = module.get(RiwayatPembayaranSppService);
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
      expect(service.findAll).toHaveBeenCalledWith(sekolah_id, search, 5, 10);
    });

    it('should call service.findAll with default limit if not provided', async () => {
      const sekolah_id = 1;
      await controller.findAll(sekolah_id);
      expect(service.findAll).toHaveBeenCalledWith(
        sekolah_id,
        undefined,
        undefined,
        10,
      );
    });
  });
});
