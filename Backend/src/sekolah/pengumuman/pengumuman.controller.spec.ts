import { Test, TestingModule } from '@nestjs/testing';
import { PengumumanController } from './pengumuman.controller';
import { PengumumanService } from './pengumuman.service';

describe('PengumumanController', () => {
  let controller: PengumumanController;
  let service: PengumumanService;

  const mockPengumumanService = {
    findAll: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    publish: jest.fn(),
    archive: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PengumumanController],
      providers: [
        {
          provide: PengumumanService,
          useValue: mockPengumumanService,
        },
      ],
    }).compile();

    controller = module.get<PengumumanController>(PengumumanController);
    service = module.get<PengumumanService>(PengumumanService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should return service results', async () => {
      const mockResult = { data: { list: [], total: 0 } };
      mockPengumumanService.findAll.mockResolvedValue(mockResult);

      const result = await controller.findAll(1, 'search', 'DRAFT', 1, 10);

      expect(result).toBe(mockResult);
      expect(service.findAll).toHaveBeenCalledWith(1, 'search', 'DRAFT', 1, 10);
    });
  });

  describe('create', () => {
    it('should return created data wrapped in data object', async () => {
      const dto = { title: 'Test' } as any;
      const mockResult = { id: 1, ...dto };
      mockPengumumanService.create.mockResolvedValue(mockResult);

      const result = await controller.create(1, dto);

      expect(result).toEqual({ data: mockResult });
      expect(service.create).toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('should return updated data wrapped in data object', async () => {
      const dto = { title: 'Updated' } as any;
      const mockResult = { id: 1, ...dto };
      mockPengumumanService.update.mockResolvedValue(mockResult);

      const result = await controller.update(1, 1, dto);

      expect(result).toEqual({ data: mockResult });
      expect(service.update).toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should call service.remove', async () => {
      mockPengumumanService.remove.mockResolvedValue({ id: 1 });
      const result = await controller.remove(1, 1);
      expect(result).toEqual({ id: 1 });
      expect(service.remove).toHaveBeenCalledWith(1, 1);
    });
  });

  describe('publish', () => {
    it('should call service.publish and wrap in data object', async () => {
      const mockResult = { id: 1, status: 'PUBLISHED' };
      mockPengumumanService.publish.mockResolvedValue(mockResult);

      const result = await controller.publish(1, 1);

      expect(result).toEqual({ data: mockResult });
      expect(service.publish).toHaveBeenCalledWith(1, 1);
    });
  });

  describe('archive', () => {
    it('should call service.archive and wrap in data object', async () => {
      const mockResult = { id: 1, status: 'ARCHIVED' };
      mockPengumumanService.archive.mockResolvedValue(mockResult);

      const result = await controller.archive(1, 1);

      expect(result).toEqual({ data: mockResult });
      expect(service.archive).toHaveBeenCalledWith(1, 1);
    });
  });
});
