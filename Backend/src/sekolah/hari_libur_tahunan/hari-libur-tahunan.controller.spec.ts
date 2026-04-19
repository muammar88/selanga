import { Test, TestingModule } from '@nestjs/testing';
import { CreateHariLiburDto } from './dto/create-hari-libur-tahunan.dto';
import { UpdateHariLiburDto } from './dto/update-hari-libur-tahunan.dto';
import { HariLiburTahunanController } from './hari-libur-tahunan.controller';
import { HariLiburTahunanService } from './hari-libur-tahunan.service';

const mockHariLiburTahunanService = {
  findAllForDropdown: jest.fn(),
  findAll: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};

describe('HariLiburTahunanController', () => {
  let controller: HariLiburTahunanController;
  let service: typeof mockHariLiburTahunanService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HariLiburTahunanController],
      providers: [
        {
          provide: HariLiburTahunanService,
          useValue: mockHariLiburTahunanService,
        },
      ],
    }).compile();

    controller = await module.resolve<HariLiburTahunanController>(
      HariLiburTahunanController,
    );
    service = module.get(HariLiburTahunanService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should return a paginated list of records', async () => {
      const expectedResult = { data: { list: [], total: 0 } };
      service.findAll.mockResolvedValue(expectedResult);

      const result = await controller.findAll(1, '', '1', '10');
      expect(result).toEqual(expectedResult);
      expect(service.findAll).toHaveBeenCalledWith(1, '', 1, 10);
    });
  });

  describe('findOne', () => {
    it('should return a specific record via pipe', async () => {
      const mockEntity = { id: 1 } as any;
      const result = await controller.findOne(mockEntity);
      expect(result).toEqual({ data: mockEntity });
    });
  });

  describe('create', () => {
    it('should create a record', async () => {
      const dto: CreateHariLiburDto = {
        day: 1,
        month: 1,
        desc: 'Test Libur Tahunan',
      };
      const mockResult = { id: 1, ...dto };
      service.create.mockResolvedValue(mockResult);

      const result = await controller.create(1, dto);
      expect(result).toEqual({ data: mockResult });
      expect(service.create).toHaveBeenCalledWith(1, dto);
    });
  });

  describe('update', () => {
    it('should update a record', async () => {
      const dto: UpdateHariLiburDto = { desc: 'Updated Libur' };
      const mockEntity = { id: 1, day: 1, month: 1, desc: 'Test' } as any;
      const mockResult = { ...mockEntity, ...dto };
      service.update.mockResolvedValue(mockResult);

      const result = await controller.update(mockEntity, dto);
      expect(result).toEqual({ data: mockResult });
      expect(service.update).toHaveBeenCalledWith(mockEntity, dto);
    });
  });

  describe('remove', () => {
    it('should remove a record', async () => {
      service.remove.mockResolvedValue(undefined);
      const mockEntity = { id: 1 } as any;

      const result = await controller.remove(mockEntity);
      expect(result).toBeUndefined();
      expect(service.remove).toHaveBeenCalledWith(mockEntity);
    });
  });
});
