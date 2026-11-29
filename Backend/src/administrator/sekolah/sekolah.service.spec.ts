import { Test, TestingModule } from '@nestjs/testing';
import * as fs from 'fs';
import { PrismaService } from 'src/prisma/prisma.service';
import { SekolahService } from './sekolah.service';
import { AuditLogService } from 'src/common/audit/audit-log.service';

describe('SekolahService', () => {
  let service: SekolahService;
  let prisma: PrismaService;

  const mockPrismaService = {
    $transaction: jest.fn(),
    sekolah: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    schoolDeletionJob: {
      findMany: jest.fn(),
    },
    schoolBroker: {
      findMany: jest.fn().mockResolvedValue([]),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    broker: {
      findMany: jest.fn().mockResolvedValue([]),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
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
        {
          provide: AuditLogService,
          useValue: { write: jest.fn() },
        },
      ],
    }).compile();

    service = module.get<SekolahService>(SekolahService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('returns each school with its own selected Site fields', async () => {
      const createdAt = new Date('2026-11-27T00:00:00.000Z');
      mockPrismaService.sekolah.findMany.mockResolvedValue([
        {
          id: 1,
          uuid: 'school-1',
          name: 'Sekolah Satu',
          logo: null,
          theme_path: 'default',
          alamat: 'Alamat satu',
          username: 'sekolah-1',
          deletion_requested_at: null,
          subscription_start_at: createdAt,
          subscription_end_at: null,
          site: {
            id: 11,
            name: 'Site Satu',
            url: 'http://satu.local:5173',
            ssl: 'https://satu.local:5173',
          },
        },
        {
          id: 2,
          uuid: 'school-2',
          name: 'Sekolah Dua',
          logo: 'logo.webp',
          theme_path: 'default',
          alamat: null,
          username: 'sekolah-2',
          deletion_requested_at: null,
          subscription_start_at: null,
          subscription_end_at: createdAt,
          site: {
            id: 12,
            name: 'Site Dua',
            url: null,
            ssl: 'https://dua.example.test/path?from=site',
          },
        },
      ]);
      mockPrismaService.sekolah.count.mockResolvedValue(2);
      mockPrismaService.schoolDeletionJob.findMany.mockResolvedValue([]);

      const result = await service.findAll('Sekolah', 2, 2);

      expect(prisma.sekolah.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          skip: 2,
          take: 2,
          include: {
            site: {
              select: {
                id: true,
                name: true,
                url: true,
                ssl: true,
              },
            },
          },
        }),
      );
      expect(result.data.total).toBe(2);
      expect(result.data.list[0]).toMatchObject({
        id: 1,
        site: {
          id: 11,
          name: 'Site Satu',
          url: 'http://satu.local:5173',
          ssl: 'https://satu.local:5173',
        },
        subscription: {
          subscription_start_at: expect.any(String),
          subscription_end_at: null,
        },
        deletionPending: false,
        deletion: null,
      });
      expect(result.data.list[1]).toMatchObject({
        id: 2,
        site: {
          id: 12,
          name: 'Site Dua',
          url: null,
          ssl: 'https://dua.example.test/path?from=site',
        },
      });
    });

    it('keeps an empty list and total intact', async () => {
      mockPrismaService.sekolah.findMany.mockResolvedValue([]);
      mockPrismaService.sekolah.count.mockResolvedValue(0);

      await expect(service.findAll()).resolves.toEqual({
        data: { list: [], total: 0 },
      });
      expect(
        mockPrismaService.schoolDeletionJob.findMany,
      ).not.toHaveBeenCalled();
    });

    it('returns null Site without changing the existing row contract', async () => {
      mockPrismaService.sekolah.findMany.mockResolvedValue([
        {
          id: 3,
          uuid: 'school-3',
          name: 'Sekolah Tanpa Site',
          logo: null,
          theme_path: 'default',
          alamat: null,
          username: 'sekolah-3',
          deletion_requested_at: null,
          subscription_start_at: null,
          subscription_end_at: null,
          site: null,
        },
      ]);
      mockPrismaService.sekolah.count.mockResolvedValue(1);
      mockPrismaService.schoolDeletionJob.findMany.mockResolvedValue([]);

      await expect(service.findAll()).resolves.toMatchObject({
        data: {
          list: [
            {
              id: 3,
              name: 'Sekolah Tanpa Site',
              site: null,
              deletionPending: false,
              deletion: null,
            },
          ],
          total: 1,
        },
      });
    });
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
