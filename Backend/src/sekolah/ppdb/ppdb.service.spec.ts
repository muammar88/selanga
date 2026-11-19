import { Test, TestingModule } from '@nestjs/testing';
import { PpdbService } from './ppdb.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import { SekolahService } from '../sekolah.service';
import { InternalServerErrorException } from '@nestjs/common';
import { PpdbStorageService } from 'src/public/ppdb/ppdb-storage.service';

describe('PpdbService', () => {
  let service: PpdbService;
  let prismaMock: MockPrismaService;

  beforeEach(async () => {
    prismaMock = createPrismaMock();
    const sekolahServiceMock = {
      getSekolahId: jest.fn().mockResolvedValue(1),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PpdbService,
        { provide: PpdbStorageService, useValue: {} },
        { provide: PrismaService, useValue: prismaMock },
        { provide: SekolahService, useValue: sekolahServiceMock },
      ],
    }).compile();

    service = module.get<PpdbService>(PpdbService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return list of ppdb and total', async () => {
      prismaMock.ppdb.findMany.mockResolvedValue([
        { id: 1, name: 'PPDB 2025' },
      ] as any);
      prismaMock.ppdb.count.mockResolvedValue(1);

      const result = await service.findAll('uuid-123');
      expect(result.data.total).toBe(1);
    });

    it('should throw InternalServerErrorException on error', async () => {
      prismaMock.ppdb.findMany.mockRejectedValue(new Error('DB Error'));
      await expect(service.findAll('uuid-123')).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('create', () => {
    it('should create ppdb successfully', async () => {
      prismaMock.$transaction.mockResolvedValue([{}, { id: 1 }]);
      const dto = {
        name: 'PPDB 2025',
        tahun_ajaran_id: 1,
        start_date: '2025-01-01',
        end_date: '2025-06-01',
      } as any;

      const result = await service.create('uuid-123', dto);
      expect(result.success).toBe(true);
    });
  });
});
