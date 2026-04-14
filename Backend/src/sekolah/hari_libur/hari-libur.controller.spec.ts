import { Test, TestingModule } from '@nestjs/testing';
import { CreateHariLiburDto } from './dto/create-hari-libur.dto';
import { HariLiburController } from './hari-libur.controller';
import { HariLiburService } from './hari-libur.service';

const mockHariLiburService = {
  findAllForDropdown: jest.fn(),
  findAll: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};

describe('HariLiburController', () => {
  let controller: HariLiburController;
  let service: typeof mockHariLiburService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [HariLiburController],
      providers: [
        { provide: HariLiburService, useValue: mockHariLiburService },
      ],
    }).compile();

    controller = await module.resolve<HariLiburController>(HariLiburController);
    service = module.get(HariLiburService);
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

  describe('create', () => {
    it('should create a record', async () => {
      const dto: CreateHariLiburDto = {
        holiday: '2024-01-01',
        desc: 'Test Libur',
      };
      const expectedResult = { id: 1, ...dto };
      service.create.mockResolvedValue(expectedResult);

      const result = await controller.create(1, dto);
      expect(result).toEqual(expectedResult);
      expect(service.create).toHaveBeenCalledWith(1, dto);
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
