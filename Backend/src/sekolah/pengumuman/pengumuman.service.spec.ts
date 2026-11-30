import {
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { StatusPengumuman } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { PengumumanService } from './pengumuman.service';

describe('PengumumanService', () => {
  let service: PengumumanService;
  let prisma: PrismaService;

  const mockPrismaService = {
    pengumuman: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PengumumanService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<PengumumanService>(PengumumanService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return a list of announcements and total count', async () => {
      const mockList = [{ id: 1, title: 'Test' }];
      const mockTotal = 1;
      mockPrismaService.pengumuman.findMany.mockResolvedValue(mockList);
      mockPrismaService.pengumuman.count.mockResolvedValue(mockTotal);

      const result = await service.findAll(1);

      expect(result).toEqual({ data: { list: mockList, total: mockTotal } });
      expect(mockPrismaService.pengumuman.findMany).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException on error', async () => {
      mockPrismaService.pengumuman.findMany.mockRejectedValue(
        new Error('Prisma error'),
      );

      await expect(service.findAll(1)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('create', () => {
    it('should create a new announcement', async () => {
      const dto = { title: 'New', icon: 'bell', content: 'content' };
      const mockCreated = { id: 1, ...dto };
      mockPrismaService.pengumuman.create.mockResolvedValue(mockCreated);

      const result = await service.create(1, dto);

      expect(result).toEqual(mockCreated);
      expect(mockPrismaService.pengumuman.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          title: dto.title,
          sekolah_id: 1,
        }),
      });
    });
  });

  describe('update', () => {
    it('should update an existing announcement', async () => {
      const dto = { title: 'Updated' };
      const mockExisting = { id: 1, title: 'Old' };
      const mockUpdated = { id: 1, title: 'Updated' };
      mockPrismaService.pengumuman.findFirst.mockResolvedValue(mockExisting);
      mockPrismaService.pengumuman.update.mockResolvedValue(mockUpdated);

      const result = await service.update(1, 1, dto);

      expect(result).toEqual(mockUpdated);
      expect(mockPrismaService.pengumuman.findFirst).toHaveBeenCalledWith({
        where: { id: 1, sekolah_id: 1 },
      });
      expect(mockPrismaService.pengumuman.update).toHaveBeenCalled();
    });

    it('should throw NotFoundException if announcement does not exist', async () => {
      mockPrismaService.pengumuman.findFirst.mockResolvedValue(null);

      await expect(service.update(999, 1, { title: 'U' })).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should not update another school announcement', async () => {
      mockPrismaService.pengumuman.findFirst.mockResolvedValue(null);

      await expect(
        service.update(999, 2, { title: 'Cross-tenant' }),
      ).rejects.toThrow(NotFoundException);
      expect(mockPrismaService.pengumuman.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should delete an announcement', async () => {
      mockPrismaService.pengumuman.findFirst.mockResolvedValue({ id: 1 });
      mockPrismaService.pengumuman.delete.mockResolvedValue({ id: 1 });

      const result = await service.remove(1, 1);

      expect(result).toEqual({ id: 1 });
      expect(mockPrismaService.pengumuman.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });
  });

  describe('publish', () => {
    it('should update status to PUBLISHED', async () => {
      mockPrismaService.pengumuman.findFirst.mockResolvedValue({ id: 1 });
      mockPrismaService.pengumuman.update.mockResolvedValue({
        id: 1,
        status: StatusPengumuman.PUBLISHED,
      });

      const result = await service.publish(1, 1);

      expect(result.status).toEqual(StatusPengumuman.PUBLISHED);
      expect(mockPrismaService.pengumuman.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { status: StatusPengumuman.PUBLISHED },
      });
    });
  });

  describe('archive', () => {
    it('should update status to ARCHIVED', async () => {
      mockPrismaService.pengumuman.findFirst.mockResolvedValue({ id: 1 });
      mockPrismaService.pengumuman.update.mockResolvedValue({
        id: 1,
        status: StatusPengumuman.ARCHIVED,
      });

      const result = await service.archive(1, 1);

      expect(result.status).toEqual(StatusPengumuman.ARCHIVED);
      expect(mockPrismaService.pengumuman.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { status: StatusPengumuman.ARCHIVED },
      });
    });
  });
});
