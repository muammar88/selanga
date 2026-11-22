import { ForbiddenException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { MobileReportAccessService } from './mobile-report-access.service';
import { MobileReportService } from './mobile-report.service';

describe('MobileReportService access boundary', () => {
  const prisma = {
    sekolah: { findFirst: jest.fn() },
    $transaction: jest.fn(),
  };
  const tx = {
    sekolah: { findFirst: jest.fn() },
    tahunAjaran: { findMany: jest.fn() },
    siswa: { count: jest.fn(), groupBy: jest.fn() },
    pegawai: { count: jest.fn(), findMany: jest.fn() },
    kelas: { findMany: jest.fn() },
    subjectSchedule: { findMany: jest.fn() },
    oneTimeHolliday: { findFirst: jest.fn() },
    annualHolliday: { findFirst: jest.fn() },
    workDay: { findMany: jest.fn() },
    workTime: { findUnique: jest.fn() },
    presensiSiswa: { findMany: jest.fn(), groupBy: jest.fn() },
  };
  const access = {
    assertCanViewReports: jest.fn(),
  };
  let service: MobileReportService;
  const identity = {
    pegawai_id: 7,
    sekolah_id: 10,
    sekolah_uuid: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    service = new MobileReportService(
      prisma as unknown as PrismaService,
      access as unknown as MobileReportAccessService,
    );
    access.assertCanViewReports.mockResolvedValue(undefined);
    tx.sekolah.findFirst.mockResolvedValue({
      id: 10,
      uuid: identity.sekolah_uuid,
      timezone: 'Asia/Jakarta',
      name: 'Sekolah A',
    });
    tx.tahunAjaran.findMany.mockResolvedValue([]);
    tx.siswa.count.mockResolvedValue(0);
    tx.siswa.groupBy.mockResolvedValue([]);
    tx.pegawai.count.mockResolvedValue(0);
    tx.pegawai.findMany.mockResolvedValue([]);
    tx.kelas.findMany.mockResolvedValue([]);
    tx.subjectSchedule.findMany.mockResolvedValue([]);
    tx.oneTimeHolliday.findFirst.mockResolvedValue(null);
    tx.annualHolliday.findFirst.mockResolvedValue(null);
    tx.workDay.findMany.mockResolvedValue([]);
    tx.presensiSiswa.findMany.mockResolvedValue([]);
    prisma.$transaction.mockImplementation(
      async (run: (client: typeof tx) => Promise<unknown>, _options: unknown) =>
        run(tx),
    );
  });

  it('checks fresh report permission before reading summary or detail data', async () => {
    access.assertCanViewReports.mockRejectedValue(
      new ForbiddenException('Laporan hanya untuk kepala sekolah.'),
    );

    await expect(service.getSummary(identity, {})).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    await expect(
      service.getDetails(identity, {
        jenis: 'pegawai',
        status: 'TERLAMBAT',
        page: 1,
        limit: 20,
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);

    expect(access.assertCanViewReports).toHaveBeenCalledTimes(2);
    expect(access.assertCanViewReports).toHaveBeenCalledWith(identity);
    expect(prisma.sekolah.findFirst).not.toHaveBeenCalled();
  });

  it('reads the complete summary inside one repeatable-read transaction', async () => {
    const result = await service.getSummary(
      identity,
      {},
      new Date('2026-11-22T01:00:00.000Z'),
    );

    expect(result.summary).toEqual({
      students_active: 0,
      employees_active: 0,
      classes: 0,
      classes_label: 'Kelas',
    });
    expect(prisma.$transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
      maxWait: 5_000,
      timeout: 15_000,
    });
    expect(tx.sekolah.findFirst).toHaveBeenCalled();
    expect(tx.siswa.count).toHaveBeenCalled();
    expect(tx.pegawai.findMany).toHaveBeenCalled();
    expect(prisma.sekolah.findFirst).not.toHaveBeenCalled();
  });
});
