import { Test, TestingModule } from '@nestjs/testing';
import { LaporanUmumService } from './laporan_umum.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { createPrismaMock, MockPrismaService } from 'src/prisma/prisma.mock';
import { NotFoundException } from '@nestjs/common';

describe('LaporanUmumService', () => {
  let service: LaporanUmumService;
  let prismaMock: MockPrismaService;

  beforeEach(async () => {
    prismaMock = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LaporanUmumService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<LaporanUmumService>(LaporanUmumService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getLaporanUmum', () => {
    it('should return laporan umum data correctly', async () => {
      prismaMock.sekolah.findUnique.mockResolvedValue({ id: 1 } as any);

      prismaMock.siswa.count
        .mockResolvedValueOnce(100) // totalSiswa
        .mockResolvedValueOnce(90); // activeSiswa

      prismaMock.presensi.count.mockResolvedValue(50); // presensiPegawaiTotal

      prismaMock.presensiSiswa.groupBy.mockResolvedValue([
        { status: 'hadir', _count: { id: 80 } },
        { status: 'izin', _count: { id: 5 } },
      ] as any);

      prismaMock.sppPayment.aggregate.mockResolvedValue({
        _sum: { amount_paid: 5_200_000, change_amount: 200_000 },
        _count: { id: 25 },
      } as any);

      prismaMock.agenda.count.mockResolvedValue(5);

      prismaMock.logs.groupBy.mockResolvedValue([
        { action: 'login', _count: { id: 100 } },
      ] as any);

      const result = await service.getLaporanUmum(
        'uuid-123',
        '2025-01-01',
        '2025-01-31',
      );

      expect(result.siswa.total).toBe(100);
      expect(result.siswa.active).toBe(90);
      expect(result.attendance.pegawai_total).toBe(50);
      expect(result.attendance.siswa_summary['hadir']).toBe(80);
      expect(result.spp.total_amount).toBe(5000000);
      expect(result.agenda.total).toBe(5);
      expect(result.logs.total).toBe(100);
      expect(prismaMock.sppPayment.aggregate).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            sekolah_id: 1,
            paid_at: {
              gte: expect.any(Date),
              lte: expect.any(Date),
            },
          }),
        }),
      );
    });

    it('should return zero when SPP aggregates are null', async () => {
      prismaMock.sekolah.findUnique.mockResolvedValue({ id: 1 } as any);
      prismaMock.siswa.count.mockResolvedValue(0);
      prismaMock.presensi.count.mockResolvedValue(0);
      prismaMock.presensiSiswa.groupBy.mockResolvedValue([]);
      prismaMock.sppPayment.aggregate.mockResolvedValue({
        _sum: { amount_paid: null, change_amount: null },
        _count: { id: 0 },
      } as any);
      prismaMock.agenda.count.mockResolvedValue(0);
      prismaMock.logs.groupBy.mockResolvedValue([]);

      const result = await service.getLaporanUmum('uuid-123');

      expect(result.spp.total_amount).toBe(0);
      expect(result.spp.total_transactions).toBe(0);
    });

    it('should throw NotFoundException if sekolah not found', async () => {
      prismaMock.sekolah.findUnique.mockResolvedValue(null);
      await expect(service.getLaporanUmum('uuid-123')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
