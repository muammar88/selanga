import { Test, TestingModule } from '@nestjs/testing';
import { AbsensiSiswaService } from './absensi_siswa.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

describe('AbsensiSiswaService', () => {
  let service: AbsensiSiswaService;
  let prismaMock: MockPrismaService;
  let tx: any;

  beforeEach(async () => {
    prismaMock = createPrismaMock();
    tx = {
      $queryRaw: jest.fn().mockResolvedValue([{ id: 1 }]),
      subjectSchedule: {
        findFirst: jest.fn().mockResolvedValue({
          id: 1,
          kelas_id: 5,
          tahun_ajaran_id: 2,
          day: 'senin',
          tahunAjaran: {
            start_date: new Date('2026-07-01T00:00:00.000Z'),
            end_date: new Date('2027-06-30T00:00:00.000Z'),
          },
        }),
      },
      siswa: {
        findFirst: jest.fn().mockResolvedValue({ id: 7 }),
      },
      presensiSiswa: {
        create: jest.fn().mockResolvedValue({ id: 1 }),
      },
    };
    prismaMock.$transaction.mockImplementation(
      (callback: (client: typeof tx) => unknown) => callback(tx),
    );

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
      siswa_id: 7,
      subject_schedule_id: 1,
      status: 'HADIR',
      presensi_date: '2026-11-23',
    };

    it('should create absensi successfully', async () => {
      prismaMock.sekolah.findUnique.mockResolvedValue({
        id: 10,
        timezone: 'Asia/Jakarta',
      } as any);

      const result = await service.create('uuid-123', createDto as any);
      expect(result.id).toBe(1);
      expect(tx.presensiSiswa.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          sekolah_id: 10,
          siswa_id: 7,
          subject_schedule_id: 1,
          presensi_date: new Date('2026-11-23T00:00:00.000Z'),
        }),
      });
    });

    it('should throw NotFoundException if sekolah not found', async () => {
      prismaMock.sekolah.findUnique.mockResolvedValue(null);
      await expect(service.create('uuid-123', createDto as any)).rejects.toThrow(NotFoundException);
    });

    it('rejects legacy schedules and out-of-period dates for new attendance', async () => {
      prismaMock.sekolah.findUnique.mockResolvedValue({
        id: 10,
        timezone: 'Asia/Jakarta',
      } as any);
      tx.subjectSchedule.findFirst.mockResolvedValue({
        id: 1,
        kelas_id: 5,
        tahun_ajaran_id: null,
        day: 'senin',
        tahunAjaran: null,
      });

      await expect(
        service.create('uuid-123', createDto as any),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(tx.presensiSiswa.create).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should delete absensi successfully', async () => {
      prismaMock.presensiSiswa.deleteMany.mockResolvedValue({ count: 1 });
      const result = await service.remove(1, 10);
      expect(result.message).toBeDefined();
      expect(prismaMock.presensiSiswa.deleteMany).toHaveBeenCalledWith({
        where: { id: 1, sekolah_id: 10 },
      });
    });
  });
});
