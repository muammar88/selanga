import { Test, TestingModule } from '@nestjs/testing';
import { PendaftarPpdbService } from './pendaftar_ppdb.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import { SekolahService } from '../sekolah.service';
import { InternalServerErrorException } from '@nestjs/common';

describe('PendaftarPpdbService', () => {
  let service: PendaftarPpdbService;
  let prismaMock: MockPrismaService;

  beforeEach(async () => {
    prismaMock = createPrismaMock();
    const sekolahServiceMock = {
      getSekolahId: jest.fn().mockResolvedValue(1),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PendaftarPpdbService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: SekolahService, useValue: sekolahServiceMock },
      ],
    }).compile();

    service = module.get<PendaftarPpdbService>(PendaftarPpdbService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return list and total', async () => {
      prismaMock.pendaftarPpdb.findMany.mockResolvedValue([{ id: 1, name: 'Calon Siswa' }] as any);
      prismaMock.pendaftarPpdb.count.mockResolvedValue(1);

      const result = await service.findAll('uuid-123');
      expect(result.data.total).toBe(1);
    });

    it('should throw InternalServerErrorException on error', async () => {
      prismaMock.pendaftarPpdb.findMany.mockRejectedValue(new Error('DB Error'));
      await expect(service.findAll('uuid-123')).rejects.toThrow(InternalServerErrorException);
    });
  });
});
