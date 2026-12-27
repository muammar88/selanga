import { Test, TestingModule } from '@nestjs/testing';
import { LaporanPresensiService } from './laporan_presensi.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import { InternalServerErrorException } from '@nestjs/common';
import { FilterLaporanPresensiDto } from './dto/filter-laporan-presensi.dto';

describe('LaporanPresensiService', () => {
  let service: LaporanPresensiService;
  let prismaMock: MockPrismaService;

  beforeEach(async () => {
    prismaMock = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LaporanPresensiService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<LaporanPresensiService>(LaporanPresensiService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getReport', () => {
    it('should return report data including summary and list', async () => {
      const mockPresensi = [
        {
          id: 1,
          presensi_date: new Date('2025-01-01'),
          check_in_time: new Date(),
          check_out_time: new Date(),
          pegawai: { name: 'A', nip: '123', jabatanSekolah: { name: 'Guru' } },
        },
      ];
      const mockPermit = [
        {
          id: 1,
          type: 'izin',
          start_permit_date: new Date('2025-01-02'),
          end_permit_date: new Date('2025-01-03'),
          pegawai: { name: 'B', nip: '124', jabatanSekolah: { name: 'Staff' } },
        },
      ];

      prismaMock.presensi.findMany.mockResolvedValue(mockPresensi as any);
      prismaMock.permit.findMany.mockResolvedValue(mockPermit as any);

      const filters: FilterLaporanPresensiDto = {
        date_start: '2025-01-01',
        date_end: '2025-01-31',
        pegawai_id: 1,
      };

      const result = await service.getReport(1, filters);

      expect(result.data.summary.hadir).toBe(1);
      expect(result.data.summary.izin).toBe(1);
      expect(result.data.list.length).toBe(2);
      expect(prismaMock.presensi.findMany).toHaveBeenCalled();
      expect(prismaMock.permit.findMany).toHaveBeenCalled();
    });

    it('does not count a check-out-only row as present', async () => {
      prismaMock.presensi.findMany.mockResolvedValue([
        {
          id: 2,
          presensi_date: new Date('2025-01-04T00:00:00.000Z'),
          check_in_time: null,
          check_out_time: new Date('2025-01-04T09:00:00.000Z'),
          attendance_evaluation: 'NOT_EVALUATED',
          evaluation_reason: 'Absen masuk belum tercatat',
          evaluation_timezone_snapshot: 'Asia/Jakarta',
          pegawai: {
            name: 'A',
            nip: '123',
            photo: null,
            jabatanSekolah: { name: 'Guru' },
          },
        },
      ] as any);
      prismaMock.permit.findMany.mockResolvedValue([] as any);

      const result = await service.getReport(1, {
        date_start: '2025-01-01',
        date_end: '2025-01-31',
      } as FilterLaporanPresensiDto);

      expect(result.data.summary.hadir).toBe(0);
      expect(result.data.list[0]).toMatchObject({
        check_in_time: null,
        check_out_time: '16:00',
        status: 'Tanpa Keterangan',
        evaluation_reason: 'Absen masuk belum tercatat',
      });
    });

    it('should throw InternalServerErrorException on error', async () => {
      prismaMock.presensi.findMany.mockRejectedValue(new Error('DB Error'));
      await expect(service.getReport(1, {} as any)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('getEmployees', () => {
    it('should return employees list', async () => {
      prismaMock.pegawai.findMany.mockResolvedValue([
        { id: 1, name: 'A' },
      ] as any);
      const result = await service.getEmployees(1);
      expect(result.data.length).toBe(1);
    });

    it('should throw InternalServerErrorException on error', async () => {
      prismaMock.pegawai.findMany.mockRejectedValue(new Error('DB Error'));
      await expect(service.getEmployees(1)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });
});
