import { Test, TestingModule } from '@nestjs/testing';
import { DaftarBeritaController } from './daftar_berita.controller';
import { DaftarBeritaService } from './daftar_berita.service';

describe('DaftarBeritaController (Admin)', () => {
  let controller: DaftarBeritaController;
  let service: DaftarBeritaService;

  const mockService = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    getTags: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [DaftarBeritaController],
      providers: [
        {
          provide: DaftarBeritaService,
          useValue: mockService,
        },
      ],
    }).compile();

    controller = await module.resolve<DaftarBeritaController>(
      DaftarBeritaController,
    );
    service = await module.resolve<DaftarBeritaService>(DaftarBeritaService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should call service.findAll with correct params', async () => {
      await controller.findAll('uuid', 'search', '2', '10');
      expect(service.findAll).toHaveBeenCalledWith('uuid', 'search', 2, 10);
    });
  });

  describe('create', () => {
    it('should call service.create', async () => {
      const dto = { title: 'Test' } as any;
      const file = { originalname: 'test.jpg' } as any;
      await controller.create('uuid', dto, file);
      expect(service.create).toHaveBeenCalledWith('uuid', dto, file);
    });
  });

  describe('update', () => {
    it('should call service.update', async () => {
      const dto = { title: 'Updated' } as any;
      const file = { originalname: 'new.jpg' } as any;
      await controller.update(1, 1, dto, file);
      expect(service.update).toHaveBeenCalledWith(1, 1, dto, file);
    });
  });

  describe('remove', () => {
    it('should call service.remove', async () => {
      await controller.remove(1, 1);
      expect(service.remove).toHaveBeenCalledWith(1, 1);
    });
  });
});
