import { InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { PermitService } from './permit.service';
import { CreatePermitDto } from './dto/create-permit.dto';
import { $Enums } from '@prisma/client';

describe('PermitService', () => {
  let service: PermitService;
  let prisma: PrismaService;

  const mockPrismaService = {
    permit: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    pegawai: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PermitService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<PermitService>(PermitService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return paginated permits', async () => {
      mockPrismaService.permit.findMany.mockResolvedValue([]);
      mockPrismaService.permit.count.mockResolvedValue(0);

      const result = await service.findAll(1, '', 1, 10);
      expect(result.data.list).toBeDefined();
      expect(result.data.total).toEqual(0);
    });
  });

  describe('findOne', () => {
    it('should return a permit if found', async () => {
      const mockPermit = { id: 1, sekolah_id: 1 };
      mockPrismaService.permit.findFirst.mockResolvedValue(mockPermit);

      const result = await service.findOne(1, 1);
      expect(result.id).toEqual(1);
    });

    it('should throw NotFoundException if not found', async () => {
      mockPrismaService.permit.findFirst.mockResolvedValue(null);
      await expect(service.findOne(99, 1)).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('should create a permit successfully', async () => {
      const dto: CreatePermitDto = {
        pegawai_id: 1,
        type: $Enums.PermitType.izin,
        start_permit_date: new Date(),
        end_permit_date: new Date(),
      };
      mockPrismaService.permit.create.mockResolvedValue({ id: 1 });

      const result = await service.create(1, dto);
      expect(result).toEqual({ error: null, message: 'Success' });
      expect(mockPrismaService.permit.create).toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should remove a permit', async () => {
      mockPrismaService.permit.delete.mockResolvedValue({ id: 1 });
      await service.remove(1);
      expect(mockPrismaService.permit.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });
  });
});
