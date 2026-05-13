import { Test, TestingModule } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import { BeritaController } from './berita.controller';
import { BeritaService } from './berita.service';

describe('BeritaController (Public)', () => {
  let controller: BeritaController;
  let service: BeritaService;

  const mockBeritaService = {
    findList: jest.fn(),
    findDetail: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BeritaController],
      providers: [
        {
          provide: BeritaService,
          useValue: mockBeritaService,
        },
      ],
    })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<BeritaController>(BeritaController);
    service = module.get<BeritaService>(BeritaService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findList', () => {
    it('should call service.findList with correct parameters', async () => {
      const uuid = 'sekolah-uuid';
      const search = 'lomba';
      const tag = 'prestasi';
      const sort = 'terbaru';
      const page = '2';
      const limit = '10';

      await controller.findList(uuid, search, tag, sort, page, limit);

      expect(service.findList).toHaveBeenCalledWith(
        uuid,
        search,
        tag,
        sort,
        2,
        10,
      );
    });

    it('should use default values for page and limit if not provided', async () => {
      const uuid = 'sekolah-uuid';
      await controller.findList(uuid);

      expect(service.findList).toHaveBeenCalledWith(
        uuid,
        undefined,
        undefined,
        undefined,
        1,
        6,
      );
    });
  });

  describe('findDetail', () => {
    it('should call service.findDetail with correct parameters', async () => {
      const uuid = 'sekolah-uuid';
      const slug = 'berita-lomba-ilmiah';

      await controller.findDetail(uuid, slug);

      expect(service.findDetail).toHaveBeenCalledWith(uuid, slug);
    });
  });
});
