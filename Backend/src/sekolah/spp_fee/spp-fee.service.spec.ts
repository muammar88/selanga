import { BadRequestException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from '../../prisma/prisma.service';
import { SppFee } from './entities/spp-fee.entity';
import { SppFeeService } from './spp-fee.service';

describe('SppFeeService', () => {
  let service: SppFeeService;

  const mockPrismaService = {
    spp: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    sppSiswa: {
      updateMany: jest.fn(),
      count: jest.fn(),
      deleteMany: jest.fn(),
    },
    $transaction: jest.fn(async (cb) => {
      // Simulate transaction by passing the mocked prisma client
      return cb(mockPrismaService);
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SppFeeService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = await module.resolve<SppFeeService>(SppFeeService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create an SPP fee and deactivate existing ones', async () => {
      mockPrismaService.spp.updateMany.mockResolvedValue({ count: 1 });
      mockPrismaService.spp.create.mockResolvedValue({
        id: 1,
        sekolah_id: 1,
        level: 10,
        amount: 250000,
        active: true,
        created_at: new Date(),
        updated_at: new Date(),
      });

      const result = await service.create(1, { level: 10, amount: 250000 });

      expect(mockPrismaService.spp.updateMany).toHaveBeenCalledWith({
        where: { sekolah_id: 1, level: 10, active: true },
        data: { active: false },
      });
      expect(mockPrismaService.spp.create).toHaveBeenCalled();
      expect(result).toBeDefined();
      expect(result.id).toBe(1);
    });
  });

  describe('findAll', () => {
    it('should return paginated SPP fees for a school', async () => {
      mockPrismaService.spp.findMany.mockResolvedValue([
        { id: 1, level: 10, amount: 100000, updated_at: new Date() },
      ]);
      mockPrismaService.spp.count.mockResolvedValue(1);

      const result = await service.findAll(1, 1, 10);
      expect(result.data.list.length).toBe(1);
      expect(result.data.total).toBe(1);
    });
  });

  describe('update', () => {
    it('should update an SPP fee and its related SppSiswa records', async () => {
      const mockSpp = {
        id: 1,
        sekolah_id: 1,
        level: 10,
        amount: 100000,
        active: true,
      } as SppFee;
      mockPrismaService.spp.update.mockResolvedValue({
        ...mockSpp,
        amount: 200000,
        updated_at: new Date(),
      });
      mockPrismaService.sppSiswa.updateMany.mockResolvedValue({ count: 5 });

      const result = await service.update(mockSpp, { amount: 200000 });

      expect(mockPrismaService.spp.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { amount: 200000 },
      });
      expect(mockPrismaService.sppSiswa.updateMany).toHaveBeenCalledWith({
        where: { spp_id: 1, paid_at: null },
        data: { amount_billed: 200000 },
      });
      expect(result).toBeDefined();
      expect(result.amount).toBe(200000);
    });
  });

  describe('remove', () => {
    it('should delete if no unpaid SppSiswa exists and there is no fallback', async () => {
      const mockSpp = {
        id: 1,
        sekolah_id: 1,
        level: 10,
        active: true,
      } as SppFee;

      mockPrismaService.sppSiswa.count.mockResolvedValue(0); // 0 paid meaning not used
      mockPrismaService.spp.findMany.mockResolvedValue([]); // no fallback
      mockPrismaService.sppSiswa.deleteMany.mockResolvedValue({ count: 0 });
      mockPrismaService.spp.delete.mockResolvedValue(mockSpp);

      const result = await service.remove(mockSpp);

      expect(result).toBeUndefined();
      expect(mockPrismaService.spp.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
      expect(mockPrismaService.sppSiswa.deleteMany).toHaveBeenCalledWith({
        where: { spp_id: 1 },
      });
    });

    it('should re-assign unpaid SppSiswa to fallback SPP if available', async () => {
      const mockSpp = {
        id: 2,
        sekolah_id: 1,
        level: 10,
        active: true,
      } as SppFee;
      const fallbackSpp = {
        id: 1,
        sekolah_id: 1,
        level: 10,
        active: false,
        amount: 150000,
      };

      mockPrismaService.sppSiswa.count.mockResolvedValue(0);
      mockPrismaService.spp.findMany.mockResolvedValue([fallbackSpp]); // fallback exists
      mockPrismaService.sppSiswa.updateMany.mockResolvedValue({ count: 2 });
      mockPrismaService.spp.update.mockResolvedValue({
        ...fallbackSpp,
        active: true,
      });
      mockPrismaService.spp.delete.mockResolvedValue(mockSpp);

      await service.remove(mockSpp);

      expect(mockPrismaService.sppSiswa.updateMany).toHaveBeenCalledWith({
        where: { spp_id: 2, paid_at: null },
        data: { spp_id: 1, amount_billed: 150000 },
      });
      expect(mockPrismaService.spp.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { active: true },
      });
      expect(mockPrismaService.spp.delete).toHaveBeenCalledWith({
        where: { id: 2 },
      });
    });

    it('should throw BadRequestException if SPP is already paid (used)', async () => {
      const mockSpp = {
        id: 1,
        sekolah_id: 1,
        level: 10,
        active: true,
      } as SppFee;
      mockPrismaService.sppSiswa.count.mockResolvedValue(2); // means paid by 2 students

      await expect(service.remove(1, mockSpp)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException on ownership mismatch', async () => {
      const mockSpp = { id: 1, sekolah_id: 2, level: 10 } as SppFee;
      await expect(service.remove(1, mockSpp)).rejects.toThrow(
        BadRequestException,
      );
    });
  });
});
