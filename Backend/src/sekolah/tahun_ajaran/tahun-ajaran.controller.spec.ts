import { Test, TestingModule } from '@nestjs/testing';
import { CreateTahunAjaranDto } from './dto/create.dto';
import { UpdateTahunAjaranDto } from './dto/update.dto';
import { TahunAjaranEntity } from './entities/tahun-ajaran.entity';
import { TahunAjaranController } from './tahun-ajaran.controller';
import { TahunAjaranService } from './tahun-ajaran.service';

describe('TahunAjaranController', () => {
  let controller: TahunAjaranController;
  let service: TahunAjaranService;

  const mockTahunAjaranService = {
    findAll: jest.fn(),
    findAllOption: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TahunAjaranController],
      providers: [
        {
          provide: TahunAjaranService,
          useValue: mockTahunAjaranService,
        },
      ],
    }).compile();

    controller = await module.resolve(TahunAjaranController);
    service = module.get<TahunAjaranService>(TahunAjaranService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should call service findAll with proper parameters', async () => {
      const mockResult = { data: { list: [], total: 0 }, message: 'Success' };
      mockTahunAjaranService.findAll.mockResolvedValue(mockResult);

      const result = await controller.findAll(1, 'search', 1, 10);
      expect(result).toEqual(mockResult);
      expect(mockTahunAjaranService.findAll).toHaveBeenCalledWith(
        1,
        'search',
        1,
        10,
      );
    });
  });

  describe('findAllOption', () => {
    it('should call service findAllOption with proper uuid', async () => {
      const mockResult = { data: { list: [] } };
      mockTahunAjaranService.findAllOption.mockResolvedValue(mockResult);

      const result = await controller.findAllOption('uuid-123');
      expect(result).toEqual(mockResult);
      expect(mockTahunAjaranService.findAllOption).toHaveBeenCalledWith(
        'uuid-123',
      );
    });
  });

  describe('findOne', () => {
    it('should return the resolved entity from pipe', async () => {
      const rec = { id: 1, name: '2023/2024' } as TahunAjaranEntity;
      const result = await controller.findOne(rec);
      expect(result).toEqual({ data: rec });
    });
  });

  describe('create', () => {
    it('should call service create with mapped parameter', async () => {
      const dto: CreateTahunAjaranDto = {
        name: '2023/2024',
        start_date: '2023-01-01',
        end_date: '2023-12-31',
      };
      const mockResult = { id: 1, ...dto };
      mockTahunAjaranService.create.mockResolvedValue(mockResult);

      const result = await controller.create(1, dto);
      expect(result).toEqual({ data: mockResult });
      expect(mockTahunAjaranService.create).toHaveBeenCalledWith(1, dto);
    });
  });

  describe('update', () => {
    it('should call service update with mapped parameter', async () => {
      const rec = { id: 1 } as TahunAjaranEntity;
      const dto: UpdateTahunAjaranDto = {
        name: 'New Name',
      };
      const mockResult = { id: 1, name: 'New Name' };

      mockTahunAjaranService.update.mockResolvedValue(mockResult);

      const result = await controller.update(17, rec, dto);
      expect(result).toEqual({ data: mockResult });
      expect(mockTahunAjaranService.update).toHaveBeenCalledWith(rec, dto, 17);
    });
  });

  describe('remove', () => {
    it('should call service remove with mapped parameter', async () => {
      const rec = { id: 1 } as TahunAjaranEntity;
      const mockResult = { message: 'Success' };
      mockTahunAjaranService.remove.mockResolvedValue(mockResult);

      const result = await controller.remove(rec);
      expect(result).toEqual(mockResult);
      expect(mockTahunAjaranService.remove).toHaveBeenCalledWith(rec);
    });
  });
});
