import { Test, TestingModule } from '@nestjs/testing';
import { BelumBayarSppController } from './belum-bayar-spp.controller';
import { BelumBayarSppService } from './belum-bayar-spp.service';
const mockBelumBayarSppService = {
  findAll: jest.fn(),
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
      expect(service.findAll).toHaveBeenCalledWith(sekolah_id, search, 5, 10);
    });
  });
});
