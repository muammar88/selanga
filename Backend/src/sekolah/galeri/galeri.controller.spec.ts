import { Test, TestingModule } from '@nestjs/testing';
import { CreateGaleriDto } from './dto/create.dto';
import { UpdateGaleriDto } from './dto/update.dto';
import { GaleriEntity } from './entities/galeri.entity';
import { GaleriController } from './galeri.controller';
import { GaleriService } from './galeri.service';

const mockGaleriService = {
  findAll: jest.fn(),
  findOne: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};

describe('GaleriController', () => {
  let controller: GaleriController;
  let service: typeof mockGaleriService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [GaleriController],
      providers: [{ provide: GaleriService, useValue: mockGaleriService }],
    }).compile();

    controller = await module.resolve<GaleriController>(GaleriController);
    service = module.get(GaleriService);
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
    it('should return a single record', async () => {
      const mockEntity = { id: 1 } as GaleriEntity;
      const expectedResult = { data: mockEntity };

      const result = await controller.findOne(mockEntity);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('create', () => {
    it('should create a record', async () => {
      const dto: CreateGaleriDto = {
        galeri_name: 'Test Galeri',
        galeri_desc: 'Test Desc',
      };
      const files = [] as Express.Multer.File[];
      const mockResult = { id: 1, ...dto };
      service.create.mockResolvedValue(mockResult);

      const result = await controller.create(1, dto, files);
      expect(result).toEqual({ data: mockResult });
      expect(service.create).toHaveBeenCalledWith(1, dto, files);
    });
  });

  describe('update', () => {
    it('should update a record', async () => {
      const mockEntity = { id: 1 } as GaleriEntity;
      const dto: UpdateGaleriDto = {
        galeri_name: 'Updated Galeri',
      };
      const files = [] as Express.Multer.File[];
      const mockResult = { id: 1, ...dto };
      service.update.mockResolvedValue(mockResult);

      const result = await controller.update(1 as any, mockEntity, dto, files);
      expect(result).toEqual({ data: mockResult });
      expect(service.update).toHaveBeenCalledWith(1, mockEntity, dto, files);
    });
  });

  describe('remove', () => {
    it('should remove a record', async () => {
      service.remove.mockResolvedValue(undefined);
      const mockEntity = { id: 1 } as GaleriEntity;

      const result = await controller.remove(1 as any, mockEntity);
      expect(result).toBeUndefined();
      expect(service.remove).toHaveBeenCalledWith(1, mockEntity);
    });
  });
});
