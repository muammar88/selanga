import { Test, TestingModule } from '@nestjs/testing';
import * as fs from 'fs';
import { PrismaService } from 'src/prisma/prisma.service';
import { SekolahService } from './sekolah.service';

describe('SekolahService', () => {
  let service: SekolahService;
  let prisma: PrismaService;

  const mockPrismaService = {
    $transaction: jest.fn(),
    sekolah: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeEach(async () => {
    mockPrismaService.$transaction.mockImplementation(
      async (operation: (tx: typeof mockPrismaService) => unknown) =>
        operation(mockPrismaService),
    );
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SekolahService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<SekolahService>(SekolahService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a school without logo', async () => {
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

      mockPrismaService.sekolah.findFirst.mockResolvedValue(null);
      mockPrismaService.sekolah.create.mockResolvedValue({ id: 1, ...dto });

      const result = await service.create(dto);

      expect(result).toBeDefined();
      expect(prisma.sekolah.create).toHaveBeenCalled();
    });

    it('should save file when logo is provided', async () => {
      const dto = {
        site_id: 1,
        name: 'SD Test',
        username: 'sdtest2',
        password: 'password123',
        alamat: 'Jl. Test',
        logo: null,
        theme_path: 'default',
        waktu_berlangganan: 12,
      };

      const mockFile = {
        originalname: 'test.png',
        buffer: Buffer.from('test contents'),
        mimetype: 'image/png',
      } as Express.Multer.File;

      // Mock fs.promises.writeFile to avoid actual file creation
      jest.spyOn(fs.promises, 'writeFile').mockResolvedValue(undefined);

      mockPrismaService.sekolah.findFirst.mockResolvedValue(null);
      mockPrismaService.sekolah.create.mockResolvedValue({
        id: 2,
        ...dto,
        logo: 'uuid.webp',
      });
      mockPrismaService.sekolah.update.mockResolvedValue({
        id: 2,
        ...dto,
        logo: '/public/sekolah/2/logo/test.webp',
      });

      const result = await service.create(dto, mockFile);

      expect(result.logo).toBeDefined();
      expect(fs.promises.writeFile).toHaveBeenCalled();
    });
  });
});
