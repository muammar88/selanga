import {
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateGaleriDto } from './dto/create.dto';
import { GaleriService } from './galeri.service';

describe('GaleriService', () => {
  let service: GaleriService;
  let prisma: PrismaService;

  const mockPrismaService = {
    gallery: {
      findMany: jest.fn(),
      count: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    imagePhoto: {
      createMany: jest.fn(),
      findMany: jest.fn(),
      deleteMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GaleriService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<GaleriService>(GaleriService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return a list of records', async () => {
      mockPrismaService.gallery.findMany.mockResolvedValue([]);
      mockPrismaService.gallery.count.mockResolvedValue(0);

      const result = await service.findAll(1);
      expect(result).toEqual({ data: { list: [], total: 0 } });
      expect(prisma.gallery.findMany).toHaveBeenCalled();
      expect(prisma.gallery.count).toHaveBeenCalled();
    });

    it('should throw an error if database query fails', async () => {
      mockPrismaService.gallery.findMany.mockRejectedValue(
        new Error('DB error'),
      );

      await expect(service.findAll(1)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('findOne', () => {
    it('should return a record by id', async () => {
      const mockRec = { id: 1, title: 'Test' };
      mockPrismaService.gallery.findFirst.mockResolvedValue(mockRec);

      const result = await service.findOne(1, 1);
      expect(result).toMatchObject(mockRec);
      expect(prisma.gallery.findFirst).toHaveBeenCalledWith({
        where: { id: 1, sekolah_id: 1 },
        include: { imagePhoto: true },
      });
    });

    it('should throw NotFoundException if record not found', async () => {
      mockPrismaService.gallery.findFirst.mockResolvedValue(null);

      await expect(service.findOne(1, 1)).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('should create a gallery without files', async () => {
      const dto: CreateGaleriDto = {
        galeri_name: 'Test Galeri',
        galeri_desc: 'Desc',
      };
      const mockGallery = { id: 1, ...dto };
      mockPrismaService.gallery.create.mockResolvedValue(mockGallery);
      mockPrismaService.gallery.findFirst.mockResolvedValue(mockGallery);

      const result = await service.create(1, dto, []);
      expect(result).toMatchObject(mockGallery);
      expect(prisma.gallery.create).toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should remove a gallery and its photos', async () => {
      const mockRec = { id: 1, sekolah_id: 1 } as any;
      mockPrismaService.imagePhoto.findMany.mockResolvedValue([]);
      mockPrismaService.imagePhoto.deleteMany.mockResolvedValue({ count: 0 });
      mockPrismaService.gallery.delete.mockResolvedValue(mockRec);

      await service.remove(1, mockRec);
      expect(prisma.imagePhoto.findMany).toHaveBeenCalledWith({
        where: { gallery_id: mockRec.id },
      });
      expect(prisma.imagePhoto.deleteMany).toHaveBeenCalled();
      expect(prisma.gallery.delete).toHaveBeenCalledWith({
        where: { id: mockRec.id },
      });
    });
  });
});
