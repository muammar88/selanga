import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateMataPelajaranDto } from './dto/create-mata-pelajaran.dto';
import { UpdateMataPelajaranDto } from './dto/update-mata-pelajaran.dto';
import { MataPelajaranService } from './mata_pelajaran.service';

describe('MataPelajaranService', () => {
  let service: MataPelajaranService;
  let prisma: PrismaService;

  const mockPrismaService = {
    sekolah: {
      findUnique: jest.fn(),
    },
    subject: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MataPelajaranService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<MataPelajaranService>(MataPelajaranService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return paginated subjects', async () => {
      mockPrismaService.subject.findMany.mockResolvedValue([]);
      mockPrismaService.subject.count.mockResolvedValue(0);

      const result = await service.findAll('uuid', '', 1, 10);
      expect(result.data.list).toBeDefined();
      expect(result.data.total).toEqual(0);
    });
  });

  describe('findOne', () => {
    it('should return a subject if found', async () => {
      const mockSekolah = { id: 1 };
      const mockSubject = { id: 1, name: 'Math', sekolah_id: 1 };
      mockPrismaService.sekolah.findUnique.mockResolvedValue(mockSekolah);
      mockPrismaService.subject.findFirst.mockResolvedValue(mockSubject);

      const result = await service.findOne('uuid', 1);
      expect(result.id).toEqual(1);
      expect(result.name).toEqual('Math');
    });

    it('should throw NotFoundException if not found', async () => {
      mockPrismaService.sekolah.findUnique.mockResolvedValue({ id: 1 });
      mockPrismaService.subject.findFirst.mockResolvedValue(null);
      await expect(service.findOne('uuid', 99)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('create', () => {
    it('should create a subject successfully', async () => {
      const dto: CreateMataPelajaranDto = { name: 'Science' };
      mockPrismaService.sekolah.findUnique.mockResolvedValue({ id: 1 });
      mockPrismaService.subject.create.mockResolvedValue({ id: 1, ...dto });

      const result = await service.create('uuid', dto);
      expect(result.name).toEqual('Science');
      expect(mockPrismaService.subject.create).toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('should update a subject successfully', async () => {
      const dto: UpdateMataPelajaranDto = { name: 'Social' };
      mockPrismaService.sekolah.findUnique.mockResolvedValue({ id: 1 });
      mockPrismaService.subject.findFirst.mockResolvedValue({
        id: 1,
        sekolah_id: 1,
      });
      mockPrismaService.subject.update.mockResolvedValue({ id: 1, ...dto });

      const result = await service.update('uuid', 1, dto);
      expect(result.name).toEqual('Social');
    });
  });

  describe('remove', () => {
    it('should remove a subject', async () => {
      mockPrismaService.sekolah.findUnique.mockResolvedValue({ id: 1 });
      mockPrismaService.subject.findFirst.mockResolvedValue({
        id: 1,
        sekolah_id: 1,
      });
      mockPrismaService.subject.delete.mockResolvedValue({ id: 1 });

      await service.remove('uuid', 1);
      expect(mockPrismaService.subject.delete).toHaveBeenCalled();
    });
  });
});
