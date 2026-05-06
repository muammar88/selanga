import { BadRequestException, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { TahunAjaranService } from './tahun-ajaran.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateTahunAjaranDto } from './dto/create.dto';
import { UpdateTahunAjaranDto } from './dto/update.dto';
import { TahunAjaranEntity } from './entities/tahun-ajaran.entity';

describe('TahunAjaranService', () => {
  let service: TahunAjaranService;
  let prisma: PrismaService;

  const mockPrismaService = {
    tahunAjaran: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    siswa: {
      count: jest.fn(),
    },
    ppdb: {
      count: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TahunAjaranService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<TahunAjaranService>(TahunAjaranService);
    prisma = module.get<PrismaService>(PrismaService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should successfully create a tahun ajaran', async () => {
      const dto: CreateTahunAjaranDto = {
        name: '2023/2024',
        start_date: '2023-07-01',
        end_date: '2024-06-30',
      };
      const mockResult = { id: 1, sekolah_id: 1, ...dto, start_date: new Date(dto.start_date), end_date: new Date(dto.end_date) };
      mockPrismaService.tahunAjaran.create.mockResolvedValue(mockResult);

      const result = await service.create(1, dto);

      expect(result.id).toBe(1);
      expect(result.name).toBe(dto.name);
      expect(result.start_date).toBe('2023-07-01');
      expect(result.end_date).toBe('2024-06-30');
      expect(mockPrismaService.tahunAjaran.create).toHaveBeenCalledWith({
        data: {
          sekolah_id: 1,
          name: dto.name,
          start_date: new Date(dto.start_date),
          end_date: new Date(dto.end_date),
        },
      });
    });

    it('should throw InternalServerErrorException on error', async () => {
      mockPrismaService.tahunAjaran.create.mockRejectedValue(new Error());
      await expect(service.create(1, {} as any)).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('findAllOption', () => {
    it('should return mapped options', async () => {
      const mockData = [{ id: 1, name: '2023/2024' }];
      mockPrismaService.tahunAjaran.findMany.mockResolvedValue(mockData);

      const result = await service.findAllOption('uuid-123');

      expect(result.data.list).toBeDefined();
      expect(mockPrismaService.tahunAjaran.findMany).toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return paginated list', async () => {
      const mockData = [{ id: 1, name: '2023/2024', start_date: new Date(), end_date: new Date() }];
      mockPrismaService.tahunAjaran.findMany.mockResolvedValue(mockData);
      mockPrismaService.tahunAjaran.count.mockResolvedValue(1);

      const result = await service.findAll(1, '2023', 1, 10);

      expect(result.data.total).toBe(1);
      expect(result.data.list.length).toBe(1);
      expect(mockPrismaService.tahunAjaran.findMany).toHaveBeenCalled();
      expect(mockPrismaService.tahunAjaran.count).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return single entity', async () => {
      const mockData = { id: 1, name: '2023/2024', start_date: new Date(), end_date: new Date() };
      mockPrismaService.tahunAjaran.findFirst.mockResolvedValue(mockData);

      const result = await service.findOne(1, 1);
      expect(result).toBeDefined();
      expect(result.id).toBe(1);
    });

    it('should throw NotFoundException if not found', async () => {
      mockPrismaService.tahunAjaran.findFirst.mockResolvedValue(null);
      await expect(service.findOne(1, 1)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update and return entity', async () => {
      const rec = { id: 1 } as TahunAjaranEntity;
      const dto: UpdateTahunAjaranDto = { name: 'New Name' };
      const mockResult = { id: 1, name: 'New Name' };

      mockPrismaService.tahunAjaran.update.mockResolvedValue(mockResult);

      const result = await service.update(rec, dto);
      expect(result.id).toBe(1);
      expect(result.name).toBe('New Name');
      expect(mockPrismaService.tahunAjaran.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { name: 'New Name' },
      });
    });
  });

  describe('remove', () => {
    it('should throw BadRequestException if siswa exists', async () => {
      mockPrismaService.siswa.count.mockResolvedValue(1);
      await expect(service.remove({ id: 1 } as TahunAjaranEntity)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if ppdb exists', async () => {
      mockPrismaService.siswa.count.mockResolvedValue(0);
      mockPrismaService.ppdb.count.mockResolvedValue(1);
      await expect(service.remove({ id: 1 } as TahunAjaranEntity)).rejects.toThrow(BadRequestException);
    });

    it('should delete entity if no relations exist', async () => {
      mockPrismaService.siswa.count.mockResolvedValue(0);
      mockPrismaService.ppdb.count.mockResolvedValue(0);
      mockPrismaService.tahunAjaran.delete.mockResolvedValue({});

      const result = await service.remove({ id: 1 } as TahunAjaranEntity);
      expect(result.message).toBeDefined();
      expect(mockPrismaService.tahunAjaran.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });
  });
});
