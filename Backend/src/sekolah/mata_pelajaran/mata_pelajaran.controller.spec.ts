import { Test, TestingModule } from '@nestjs/testing';
import { MataPelajaranController } from './mata_pelajaran.controller';
import { MataPelajaranService } from './mata_pelajaran.service';
import { CreateMataPelajaranDto } from './dto/create-mata-pelajaran.dto';
import { UpdateMataPelajaranDto } from './dto/update-mata-pelajaran.dto';

describe('MataPelajaranController', () => {
  let controller: MataPelajaranController;
  let service: MataPelajaranService;

  const mockMataPelajaranService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [MataPelajaranController],
      providers: [
        {
          provide: MataPelajaranService,
          useValue: mockMataPelajaranService,
        },
      ],
    }).compile();

    controller = await module.resolve<MataPelajaranController>(
      MataPelajaranController,
    );
    service = module.get<MataPelajaranService>(MataPelajaranService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should return a list of mata pelajaran', async () => {
      const mockResult = { data: { list: [], total: 0 } };
      mockMataPelajaranService.findAll.mockResolvedValue(mockResult);

      const result = await controller.findAll('uuid', '', '1', '10');
      expect(result).toBe(mockResult);
      expect(service.findAll).toHaveBeenCalledWith('uuid', '', 1, 10);
    });
  });

  describe('create', () => {
    it('should create and return mata pelajaran wrapped in data', async () => {
      const dto: CreateMataPelajaranDto = { name: 'Math' };
      const mockEntity = { id: 1, name: 'Math' };
      mockMataPelajaranService.create.mockResolvedValue(mockEntity);

      const result = await controller.create('uuid', dto);
      expect(result).toEqual({ data: mockEntity });
      expect(service.create).toHaveBeenCalledWith('uuid', dto);
    });
  });

  describe('findOne', () => {
    it('should return a single mata pelajaran wrapped in data', async () => {
      const mockEntity = { id: 1, name: 'Math' };
      mockMataPelajaranService.findOne.mockResolvedValue(mockEntity);

      const result = await controller.findOne('uuid', 1);
      expect(result).toEqual({ data: mockEntity });
      expect(service.findOne).toHaveBeenCalledWith('uuid', 1);
    });
  });

  describe('update', () => {
    it('should update and return mata pelajaran wrapped in data', async () => {
      const dto: UpdateMataPelajaranDto = { name: 'Science' };
      const mockEntity = { id: 1, name: 'Science' };
      mockMataPelajaranService.update.mockResolvedValue(mockEntity);

      const result = await controller.update('uuid', 1, dto);
      expect(result).toEqual({ data: mockEntity });
      expect(service.update).toHaveBeenCalledWith('uuid', 1, dto);
    });
  });
});
