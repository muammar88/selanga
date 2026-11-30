import { Test, TestingModule } from '@nestjs/testing';
import { AbsensiSiswaService } from './absensi_siswa.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { StatusPresensiSiswa } from '@prisma/client';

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
      async (callback: (client: typeof tx) => Promise<unknown>) =>
        callback(tx),
    );
    prismaMock.sekolah.findFirst.mockResolvedValue({
      id: 10,
      timezone: 'Asia/Jakarta',
    } as any);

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
      const mockList = [
        {
          id: 1,
          presensi_date: new Date('2026-11-21T00:00:00.000Z'),
          status: StatusPresensiSiswa.HADIR,
          note: null,
          scanned_at: null,
          siswa: { id: 81, name: 'Siswa 1', nis: '081' },
          recordedByPegawai: null,
          subjectSchedule: {
            id: 12,
            day: 'sabtu',
            start_time: '08:00',
            end_time: '09:30',
            subject: { name: 'Matematika' },
            pegawai: { id: 7, name: 'Guru', photo: null },
            kelas: { id: 3, name: 'XI IPA 1' },
            room: { name: 'Ruang 4' },
            tahunAjaran: {
              id: 4,
              name: '2026/2027',
              start_date: new Date('2026-07-01T00:00:00.000Z'),
              end_date: new Date('2027-06-30T00:00:00.000Z'),
            },
          },
        },
      ];
      prismaMock.presensiSiswa.findMany.mockResolvedValue(mockList as any);
      prismaMock.presensiSiswa.count.mockResolvedValue(1);
      prismaMock.presensiSiswa.groupBy.mockResolvedValue([
        {
          status: StatusPresensiSiswa.HADIR,
          _count: { _all: 1 },
        },
      ] as any);

      const result = await service.findAll('uuid-123', {
        category: 'mata_pelajaran',
        page: 1,
        limit: 10,
      });

      expect(result.data.list[0]).toMatchObject({
        record_key: 'mata_pelajaran:1',
        siswa: { name: 'Siswa 1' },
      });
      expect(result.data.total).toBe(1);
      expect(prismaMock.presensiSiswa.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            sekolah_id: 10,
            presensi_date: expect.any(Object),
          }),
        }),
      );
    });

    it('should throw InternalServerErrorException on error', async () => {
      prismaMock.presensiSiswa.findMany.mockRejectedValue(new Error('DB Error'));
      await expect(
        service.findAll('uuid-123', {
          category: 'mata_pelajaran',
          page: 1,
          limit: 10,
        }),
      ).rejects.toThrow(InternalServerErrorException);
    });

    it('returns an honest summary for saved general records and their class snapshot', async () => {
      prismaMock.presensiSiswaUmum.findMany.mockResolvedValue([
        {
          id: 31,
          presensi_date: new Date('2026-11-21T00:00:00.000Z'),
          status: StatusPresensiSiswa.HADIR,
          scanned_at: new Date('2026-11-21T01:05:00.000Z'),
          class_name_at_scan: 'XI IPA 1',
          class_snapshot_available: true,
          siswa: {
            id: 81,
            name: 'Siti Aminah',
            nis: '081',
            kelas: { id: 9, name: 'XI IPA 2' },
          },
          jenisAbsensiUmum: { id: 21, name: 'Apel Pagi' },
          tahunAjaran: {
            id: 4,
            name: '2026/2027',
            start_date: new Date('2026-07-01T00:00:00.000Z'),
            end_date: new Date('2027-06-30T00:00:00.000Z'),
          },
          recordedByPegawai: { id: 7, name: 'Guru Pencatat' },
        },
      ] as any);
      prismaMock.presensiSiswaUmum.count.mockResolvedValue(5);
      prismaMock.presensiSiswaUmum.groupBy.mockResolvedValue([
        {
          status: StatusPresensiSiswa.HADIR,
          _count: { _all: 5 },
        },
      ] as any);

      const result = await service.findAll('uuid-123', {
        category: 'umum',
        month: '2026-11',
        page: 1,
        limit: 10,
      });

      expect((result.data.list[0] as any)).toMatchObject({
        record_key: 'umum:31',
        class_at_scan: {
          available: true,
          name: 'XI IPA 1',
          display_name: 'XI IPA 1',
        },
        current_kelas: { name: 'XI IPA 2' },
        scanned_time: '08:05',
        recorded_by: { name: 'Guru Pencatat' },
      });
      expect(result.data.summary).toMatchObject({
        total_records: 5,
        hadir: 5,
        alpha: 0,
        present_percentage: 100,
        label: 'Hadir dari catatan tersimpan',
      });
    });

    it('keeps legacy snapshots explicit instead of using the current class', async () => {
      prismaMock.presensiSiswaUmum.findMany.mockResolvedValue([
        {
          id: 32,
          presensi_date: new Date('2026-11-20T00:00:00.000Z'),
          status: StatusPresensiSiswa.HADIR,
          scanned_at: new Date('2026-11-20T01:05:00.000Z'),
          class_name_at_scan: null,
          class_snapshot_available: false,
          siswa: {
            id: 82,
            name: 'Rizky Pratama',
            nis: null,
            kelas: { id: 9, name: 'Kelas Sekarang' },
          },
          jenisAbsensiUmum: { id: 21, name: 'Apel Pagi' },
          tahunAjaran: {
            id: 4,
            name: '2026/2027',
            start_date: new Date('2026-07-01T00:00:00.000Z'),
            end_date: new Date('2027-06-30T00:00:00.000Z'),
          },
          recordedByPegawai: { id: 7, name: 'Guru Pencatat' },
        },
      ] as any);
      prismaMock.presensiSiswaUmum.count.mockResolvedValue(1);
      prismaMock.presensiSiswaUmum.groupBy.mockResolvedValue([] as any);

      const result = await service.findAll('uuid-123', {
        category: 'umum',
        month: '2026-11',
        page: 1,
        limit: 10,
      });

      expect((result.data.list[0] as any).class_at_scan).toEqual({
        available: false,
        name: null,
        display_name: 'Kelas saat scan tidak tersedia',
      });
    });

    it('rejects an academic-year filter from another school', async () => {
      prismaMock.tahunAjaran.findFirst.mockResolvedValue(null);

      await expect(
        service.findAll('uuid-123', {
          category: 'umum',
          tahun_ajaran_id: 99,
          page: 1,
          limit: 10,
        }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(prismaMock.presensiSiswaUmum.findMany).not.toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return absensi if found', async () => {
      const mockAbsensi = { id: 1 };
      prismaMock.presensiSiswa.findFirst.mockResolvedValue(mockAbsensi as any);

      const result = await service.findOne(1, 1);
      expect(result).toEqual(mockAbsensi);
      expect(prismaMock.presensiSiswa.findFirst).toHaveBeenCalledWith({
        where: { id: 1, sekolah_id: 1 },
        include: {
          recordedByPegawai: { select: { id: true, name: true } },
        },
      });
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
