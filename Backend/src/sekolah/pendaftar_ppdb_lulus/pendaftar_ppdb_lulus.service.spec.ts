import { Test, TestingModule } from '@nestjs/testing';
import { PendaftarPpdbLulusService } from './pendaftar_ppdb_lulus.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import { InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { SekolahService } from '../sekolah.service';

describe('PendaftarPpdbLulusService', () => {
  let service: PendaftarPpdbLulusService;
  let prismaMock: MockPrismaService;
  let sekolahServiceMock: Partial<SekolahService>;

  beforeEach(async () => {
    prismaMock = createPrismaMock();
    sekolahServiceMock = {};

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PendaftarPpdbLulusService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: SekolahService, useValue: sekolahServiceMock },
      ],
    }).compile();

    service = module.get<PendaftarPpdbLulusService>(PendaftarPpdbLulusService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return list of passed applicants and total', async () => {
      const mockPendaftar = [{ id: 1, name: 'Siswa A' }];
      prismaMock.pendaftarPpdb.findMany.mockResolvedValue(mockPendaftar as any);
      prismaMock.pendaftarPpdb.count.mockResolvedValue(1);

      const result = await service.findAll('uuid-123', 'Siswa', 1, 1, 10);

      expect(result.data.list.length).toBe(1);
      expect(result.data.total).toBe(1);
      expect(prismaMock.pendaftarPpdb.findMany).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException on error', async () => {
      prismaMock.pendaftarPpdb.findMany.mockRejectedValue(new Error('DB Error'));
      await expect(service.findAll('uuid-123')).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('unpass', () => {
    it('should update status to pending', async () => {
      prismaMock.pendaftarPpdb.findUnique.mockResolvedValue({ id: 1 } as any);
      prismaMock.pendaftarPpdb.update.mockResolvedValue({ id: 1, status_lulus: 'pending' } as any);

      const result = await service.unpass(1);
      expect(result.status_lulus).toBe('pending');
    });

    it('should throw NotFoundException if not found', async () => {
      prismaMock.pendaftarPpdb.findUnique.mockResolvedValue(null);
      await expect(service.unpass(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('migrate', () => {
    it('should migrate passed applicant to siswa', async () => {
      prismaMock.pendaftarPpdb.findUnique.mockResolvedValue({
        id: 1,
        status_lulus: 'lulus',
        sekolah_id: 1,
        ppdb: { tahun_ajaran_id: 1 },
      } as any);

      prismaMock.parent.findFirst.mockResolvedValue({ id: 1 } as any);
      prismaMock.siswa.create.mockResolvedValue({ id: 2, name: 'Siswa Baru' } as any);
      prismaMock.pendaftarPpdb.update.mockResolvedValue({ id: 1 } as any);

      const result = await service.migrate(1);
      expect(result.message).toBe('Berhasil migrasi pendaftar ke siswa');
      expect(result.data.name).toBe('Siswa Baru');
    });

    it('should create dummy parent if not found', async () => {
      prismaMock.pendaftarPpdb.findUnique.mockResolvedValue({
        id: 1,
        status_lulus: 'lulus',
        sekolah_id: 1,
        ppdb: { tahun_ajaran_id: 1 },
      } as any);

      prismaMock.parent.findFirst.mockResolvedValue(null);
      prismaMock.parent.create.mockResolvedValue({ id: 2 } as any);
      prismaMock.siswa.create.mockResolvedValue({ id: 3, name: 'Siswa Baru' } as any);
      prismaMock.pendaftarPpdb.update.mockResolvedValue({ id: 1 } as any);

      await service.migrate(1);
      expect(prismaMock.parent.create).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException if not lulus', async () => {
      prismaMock.pendaftarPpdb.findUnique.mockResolvedValue({
        id: 1,
        status_lulus: 'pending',
      } as any);

      await expect(service.migrate(1)).rejects.toThrow(InternalServerErrorException);
    });
  });
});
