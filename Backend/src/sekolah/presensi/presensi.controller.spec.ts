import { Test, TestingModule } from '@nestjs/testing';
import { CreatePresensiDto } from './dto/create-presensi.dto';
import { PresensiController } from './presensi.controller';
import { PresensiService } from './presensi.service';

describe('PresensiController', () => {
  let controller: PresensiController;
  let service: PresensiService;

  const mockPresensiService = {
    findAll: jest.fn(),
    findDataPegawai: jest.fn(),
    create: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PresensiController],
      providers: [
        {
          provide: PresensiService,
          useValue: mockPresensiService,
        },
      ],
    }).compile();

    controller = await module.resolve<PresensiController>(PresensiController);
    service = module.get<PresensiService>(PresensiService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should return paginated presensi data', async () => {
      const mockResult = { data: { list: [], total: 0 } };
      mockPresensiService.findAll.mockResolvedValue(mockResult);

      const result = await controller.findAll(1, {
        date_start: '2024-01-01',
        date_end: '2024-01-31',
        page: '1',
        limit: '10',
      });

      expect(result).toBe(mockResult);
      expect(service.findAll).toHaveBeenCalledWith(
        1,
        '2024-01-01',
        '2024-01-31',
        1,
        10,
      );
    });
  });

  describe('create', () => {
    it('should create and return success message wrapped in data', async () => {
      const dto: CreatePresensiDto = {
        pegawai_id: 1,
        date_presensi: '2024-01-01',
        check_in_time: '08:00',
        check_out_time: '17:00',
      };

      const mockResponse = { error: null, message: 'Success' };
      mockPresensiService.create.mockResolvedValue(mockResponse);

      const result = await controller.create(1, dto);

      expect(result).toEqual({ data: mockResponse });
      expect(service.create).toHaveBeenCalledWith(1, dto);
    });
  });

  describe('remove', () => {
    it('should remove a presensi record', async () => {
      const mockEntity = { id: 1 };
      mockPresensiService.remove.mockResolvedValue(undefined);

      await controller.remove(mockEntity);

      expect(service.remove).toHaveBeenCalledWith(1);
    });
  });
});
