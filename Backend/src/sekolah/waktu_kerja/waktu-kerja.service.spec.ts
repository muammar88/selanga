import {
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateWaktuKerjaDto } from './dto/create-waktu-kerja.dto';
import { UpdateWaktuKerjaDto } from './dto/update-waktu-kerja.dto';
import { WaktuKerjaEntity } from './entities/waktu-kerja.entity';
import { WaktuKerjaService } from './waktu-kerja.service';

describe('WaktuKerjaService', () => {
  let service: WaktuKerjaService;
  let prisma: PrismaService;

  const mockPrismaService = {
    workTime: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    workDay: {
      findUnique: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WaktuKerjaService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<WaktuKerjaService>(WaktuKerjaService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return a list of waktu-kerja and total count', async () => {
      const mockWaktuKerjas = [
        {
          id: 1,
          work_day_id: 1,
          start_check_in: '07:00',
          end_check_in: '08:00',
          start_check_out: '16:00',
          end_check_out: '17:00',
          workDay: { name: 'Senin' },
        },
      ];
      mockPrismaService.workTime.findMany.mockResolvedValue(mockWaktuKerjas);
      mockPrismaService.workTime.count.mockResolvedValue(1);

      const result = await service.findAll(1, 1, 10);

      expect(result.data.list.length).toEqual(1);
      expect(result.data.total).toEqual(1);
      expect(prisma.workTime.findMany).toHaveBeenCalled();
      expect(prisma.workTime.count).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException on error', async () => {
      mockPrismaService.workTime.findMany.mockRejectedValue(new Error());
      await expect(service.findAll(1, 1, 10)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('findOne', () => {
    it('should return a waktu-kerja if found', async () => {
      const mockWaktuKerja = { id: 1, work_day_id: 1 };
      mockPrismaService.workTime.findUnique.mockResolvedValue(mockWaktuKerja);

      const result = await service.findOne(1);
      expect(result.id).toEqual(1);
      expect(prisma.workTime.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: { workDay: true },
      });
    });

    it('should throw NotFoundException if waktu kerja not found', async () => {
      mockPrismaService.workTime.findUnique.mockResolvedValue(null);

      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    const createDto: CreateWaktuKerjaDto = {
      work_day_id: 1,
      start_check_in: '07:00',
      end_check_in: '08:00',
      start_check_out: '16:00',
      end_check_out: '17:00',
    };

    it('should create a new waktu-kerja if valid', async () => {
      mockPrismaService.workDay.findUnique.mockResolvedValue({ id: 1 });
      mockPrismaService.workTime.findFirst.mockResolvedValue(null);
      mockPrismaService.workTime.create.mockResolvedValue({
        id: 2,
        sekolah_id: 1,
        ...createDto,
      });

      const result = await service.create(1, createDto);

      expect(result).toBeDefined();
      expect(prisma.workTime.create).toHaveBeenCalled();
    });

    it('should throw NotFoundException if workDay not found', async () => {
      mockPrismaService.workDay.findUnique.mockResolvedValue(null);

      await expect(service.create(1, createDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ConflictException if duplicate work_day_id', async () => {
      mockPrismaService.workDay.findUnique.mockResolvedValue({ id: 1 });
      mockPrismaService.workTime.findFirst.mockResolvedValue({ id: 3 });

      await expect(service.create(1, createDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('update', () => {
    const mockWaktuKerja = {
      id: 1,
      work_day_id: 1,
    } as WaktuKerjaEntity;
    const updateDto: UpdateWaktuKerjaDto = {
      work_day_id: 2,
      start_check_in: '06:00',
    };

    it('should update waktu-kerja successfully', async () => {
      mockPrismaService.workDay.findUnique.mockResolvedValue({ id: 2 });
      mockPrismaService.workTime.findFirst.mockResolvedValue(null);
      mockPrismaService.workTime.update.mockResolvedValue({
        ...mockWaktuKerja,
        work_day_id: 2,
        start_check_in: '06:00',
      });

      const result = await service.update(mockWaktuKerja, updateDto);

      expect(result.start_check_in).toEqual('06:00');
      expect(prisma.workTime.update).toHaveBeenCalled();
    });

    it('should throw NotFoundException if new workDay is not found', async () => {
      mockPrismaService.workDay.findUnique.mockResolvedValue(null);

      await expect(service.update(mockWaktuKerja, updateDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ConflictException if updated to a conflicted work_day_id', async () => {
      mockPrismaService.workDay.findUnique.mockResolvedValue({ id: 2 });
      mockPrismaService.workTime.findFirst.mockResolvedValue({ id: 3 });

      await expect(service.update(mockWaktuKerja, updateDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('remove', () => {
    it('should remove a waktu-kerja', async () => {
      const mockWaktuKerja = { id: 1 } as WaktuKerjaEntity;
      mockPrismaService.workTime.delete.mockResolvedValue(mockWaktuKerja);

      await service.remove(mockWaktuKerja);
      expect(prisma.workTime.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });

    it('should throw Error if delete fails', async () => {
      const mockWaktuKerja = { id: 1 } as WaktuKerjaEntity;
      mockPrismaService.workTime.delete.mockRejectedValue(new Error());

      await expect(service.remove(mockWaktuKerja)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });
});
