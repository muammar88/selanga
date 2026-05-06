import { Test, TestingModule } from '@nestjs/testing';
import { AbsensiSiswaService } from './absensi_siswa.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import { InternalServerErrorException, NotFoundException } from '@nestjs/common';

describe('AbsensiSiswaService', () => {
  let service: AbsensiSiswaService;
  let prismaMock: MockPrismaService;

  beforeEach(async () => {
    prismaMock = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AbsensiSiswaService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<AbsensiSiswaService>(AbsensiSiswaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return absensi list and total', async () => {
      const mockList = [{ id: 1, siswa: { name: 'Siswa 1' } }];
      prismaMock.presensiSiswa.findMany.mockResolvedValue(mockList as any);
      prismaMock.presensiSiswa.count.mockResolvedValue(1);

      const result = await service.findAll('uuid-123');

      expect(result.data.list).toEqual(mockList);
      expect(result.data.total).toBe(1);
    });

    it('should throw InternalServerErrorException on error', async () => {
      prismaMock.presensiSiswa.findMany.mockRejectedValue(new Error('DB Error'));
      await expect(service.findAll('uuid-123')).rejects.toThrow(InternalServerErrorException);
    });
  });

  describe('findOne', () => {
    it('should return absensi if found', async () => {
      const mockAbsensi = { id: 1 };
      prismaMock.presensiSiswa.findUnique.mockResolvedValue(mockAbsensi as any);

      const result = await service.findOne(1);
      expect(result).toEqual(mockAbsensi);
    });
  });

  describe('create', () => {
    const createDto = {
      siswa_id: 1,
      subject_schedule_id: 1,
      status: 'hadir',
      presensi_date: '2025-01-01',
    };

    it('should create absensi successfully', async () => {
      prismaMock.sekolah.findUnique.mockResolvedValue({ id: 10 } as any);
      prismaMock.presensiSiswa.create.mockResolvedValue({ id: 1, ...createDto } as any);

      const result = await service.create('uuid-123', createDto as any);
      expect(result.id).toBe(1);
      expect(prismaMock.presensiSiswa.create).toHaveBeenCalled();
    });

    it('should throw NotFoundException if sekolah not found', async () => {
      prismaMock.sekolah.findUnique.mockResolvedValue(null);
      await expect(service.create('uuid-123', createDto as any)).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should delete absensi successfully', async () => {
      prismaMock.presensiSiswa.delete.mockResolvedValue({ id: 1 } as any);
      const result = await service.remove(1);
      expect(result.id).toBe(1);
    });
  });
});
