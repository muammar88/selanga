import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { SekolahController } from './sekolah.controller';
import { SekolahService } from './sekolah.service';

describe('SekolahController', () => {
  let controller: SekolahController;
  let service: SekolahService;

  const mockSekolahService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [SekolahController],
      providers: [
        {
          provide: SekolahService,
          useValue: mockSekolahService,
        },
        {
          provide: PrismaService,
          useValue: {},
        },
      ],
    }).compile();

    controller = module.get<SekolahController>(SekolahController);
    service = module.get<SekolahService>(SekolahService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('findAll', () => {
    it('should return an array of schools', async () => {
      const result = [{ id: 1, name: 'SD Test' }];
      mockSekolahService.findAll.mockResolvedValue(result);

      expect(await controller.findAll()).toBe(result);
    });
  });

  describe('create', () => {
    it('should call service.create with dto and file', async () => {
      const dto = {
        site_id: 1,
        name: 'SD Test',
        username: 'sdtest',
        password: 'password123',
        alamat: 'Jl. Test',
        logo: null,
        theme_path: 'default',
        waktu_berlangganan: 12,
      };
      const file = { originalname: 'test.png' } as Express.Multer.File;

      await controller.create(dto, file);

      expect(service.create).toHaveBeenCalledWith(dto, file);
    });
  });
});
