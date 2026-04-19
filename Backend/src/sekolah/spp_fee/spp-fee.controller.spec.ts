import { Test, TestingModule } from '@nestjs/testing';
import { SppFee } from './entities/spp-fee.entity';
import { SppFeeController } from './spp-fee.controller';
import { SppFeeService } from './spp-fee.service';

describe('SppFeeController', () => {
  let controller: SppFeeController;
  let service: SppFeeService;

  const mockSppFeeService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SppFeeController],
      providers: [
        {
          provide: SppFeeService,
          useValue: mockSppFeeService,
        },
      ],
    }).compile();

    controller = await module.resolve<SppFeeController>(SppFeeController);
    service = await module.resolve<SppFeeService>(SppFeeService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create an SPP fee', async () => {
      const createDto = { level: 10, amount: 250000 };
      const mockResult = { id: 1, level: 10, amount: 250000 };
      mockSppFeeService.create.mockResolvedValue(mockResult);

      const result = await controller.create(1, createDto);
      expect(result).toEqual({ data: mockResult });
      expect(service.create).toHaveBeenCalledWith(1, createDto);
    });
  });

  describe('findAll', () => {
    it('should retrieve all SPP fees', async () => {
      const mockResult = { data: { list: [], total: 0 } };
      mockSppFeeService.findAll.mockResolvedValue(mockResult);
      const result = await controller.findAll(1);
      expect(result).toEqual(mockResult);
      expect(service.findAll).toHaveBeenCalledWith(1, 1, 10);
    });
  });

  describe('findOne', () => {
    it('should return a specific SPP fee via pipe', async () => {
      const mockSpp = { id: 1, sekolah_id: 1, level: 10 } as SppFee;
      // In controller, sppFee object is directly returned in { data: sppFee }
      // because findOne controller doesn't call service.findOne anymore due to the Pipe!
      const result = await controller.findOne(mockSpp);
      expect(result).toEqual({ data: mockSpp });
    });
  });

  describe('update', () => {
    it('should update an SPP fee', async () => {
      const mockSpp = { id: 1, sekolah_id: 1, level: 10 } as SppFee;
      const updateDto = { amount: 300000 };
      const mockResult = { id: 1, amount: 300000 };
      mockSppFeeService.update.mockResolvedValue(mockResult);

      const result = await controller.update(mockSpp, updateDto);
      expect(service.update).toHaveBeenCalledWith(mockSpp, updateDto);
      expect(result).toEqual({ data: mockResult });
    });
  });

  describe('remove', () => {
    it('should remove an SPP fee with no return content', async () => {
      const mockSpp = { id: 1, sekolah_id: 1, level: 10 } as SppFee;
      mockSppFeeService.remove.mockResolvedValue(undefined);

      const result = await controller.remove(mockSpp);
      expect(service.remove).toHaveBeenCalledWith(mockSpp);
      expect(result).toBeUndefined();
    });
  });
});
