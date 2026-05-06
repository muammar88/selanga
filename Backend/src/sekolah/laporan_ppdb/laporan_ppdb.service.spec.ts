import { Test, TestingModule } from '@nestjs/testing';
import { LaporanPpdbService } from './laporan_ppdb.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import { InternalServerErrorException } from '@nestjs/common';

describe('LaporanPpdbService', () => {
  let service: LaporanPpdbService;
  let prismaMock: MockPrismaService;

  beforeEach(async () => {
    prismaMock = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LaporanPpdbService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<LaporanPpdbService>(LaporanPpdbService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getSummary', () => {
    it('should return summary data correctly', async () => {
      // Mock returns: total, lulus, tidak_lulus, pending
      prismaMock.pendaftarPpdb.count
        .mockResolvedValueOnce(10) // total
        .mockResolvedValueOnce(5)  // lulus
        .mockResolvedValueOnce(3)  // tidak_lulus
        .mockResolvedValueOnce(2); // pending

      const result = await service.getSummary('uuid-123', 1);

      expect(result.data).toBeDefined();
      expect(prismaMock.pendaftarPpdb.count).toHaveBeenCalledTimes(4);
    });

    it('should throw InternalServerErrorException on error', async () => {
      prismaMock.pendaftarPpdb.count.mockRejectedValue(new Error('DB Error'));
      await expect(service.getSummary('uuid-123')).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('getPpdbPeriods', () => {
    it('should return PPDB periods', async () => {
      prismaMock.ppdb.findMany.mockResolvedValue([{ id: 1, name: 'Gelombang 1' }] as any);

      const result = await service.getPpdbPeriods('uuid-123');

      expect(result.data).toBeDefined();
      expect(prismaMock.ppdb.findMany).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException on error', async () => {
      prismaMock.ppdb.findMany.mockRejectedValue(new Error('DB Error'));
      await expect(service.getPpdbPeriods('uuid-123')).rejects.toThrow(InternalServerErrorException);
    });
  });
});
