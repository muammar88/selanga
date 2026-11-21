import { BadRequestException, ConflictException } from '@nestjs/common';
import { StatusPresensiSiswa, StatusSiswa } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { MobileStudentAttendanceService } from './mobile-student-attendance.service';

describe('MobileStudentAttendanceService', () => {
  const now = new Date('2026-11-21T01:00:00.000Z'); // Saturday, 08:00 Jakarta
  const identity = {
    pegawai_id: 7,
    sekolah_id: 10,
    sekolah_uuid: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  };
  const schedule = {
    id: 12,
    kelas_id: 3,
    day: 'sabtu',
    start_time: '08:00',
    end_time: '09:30',
    subject: { name: 'Matematika' },
    kelas: { id: 3, name: 'XI IPA 1' },
    room: { name: 'Ruang 4' },
  };
  const tx = {
    $queryRaw: jest.fn(),
    subjectSchedule: { findFirst: jest.fn() },
    siswa: { findMany: jest.fn() },
    presensiSiswa: {
      findMany: jest.fn(),
      createMany: jest.fn(),
      count: jest.fn(),
      groupBy: jest.fn(),
      findFirst: jest.fn(),
    },
  };
  const prisma = {
    sekolah: { findFirst: jest.fn() },
    subjectSchedule: { findMany: jest.fn(), findFirst: jest.fn() },
    siswa: { findMany: jest.fn(), count: jest.fn() },
    presensiSiswa: {
      findMany: jest.fn(),
      count: jest.fn(),
      groupBy: jest.fn(),
    },
    $transaction: jest.fn(),
  };
  let service: MobileStudentAttendanceService;

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.sekolah.findFirst.mockResolvedValue({
      id: 10,
      uuid: identity.sekolah_uuid,
      timezone: 'Asia/Jakarta',
      name: 'Sekolah A',
    });
    prisma.$transaction.mockImplementation(
      (callback: (client: typeof tx) => unknown) => callback(tx),
    );
    tx.$queryRaw.mockResolvedValue([{ id: 12 }]);
    tx.subjectSchedule.findFirst.mockResolvedValue(schedule);
    tx.siswa.findMany.mockResolvedValue([{ id: 81 }, { id: 82 }]);
    tx.presensiSiswa.findMany.mockResolvedValue([]);
    tx.presensiSiswa.createMany.mockResolvedValue({ count: 2 });
    service = new MobileStudentAttendanceService(
      prisma as unknown as PrismaService,
    );
  });

  const dto = {
    subject_schedule_id: 12,
    date: '2026-11-21',
    entries: [
      {
        siswa_id: 81,
        status: StatusPresensiSiswa.HADIR,
        note: '  Hadir  ',
      },
      {
        siswa_id: 82,
        status: StatusPresensiSiswa.IZIN,
        note: undefined,
      },
    ],
  };

  it('rejects duplicate students before opening a write transaction', async () => {
    await expect(
      service.saveRoster(
        identity,
        {
          ...dto,
          entries: [dto.entries[0], { ...dto.entries[1], siswa_id: 81 }],
        },
        now,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rejects backdated or future saves outside the school date', async () => {
    await expect(
      service.saveRoster(identity, { ...dto, date: '2026-11-20' }, now),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rolls back the whole batch when one existing entry differs', async () => {
    tx.presensiSiswa.findMany.mockResolvedValue([
      {
        siswa_id: 81,
        status: StatusPresensiSiswa.SAKIT,
        note: null,
      },
    ]);

    await expect(service.saveRoster(identity, dto, now)).rejects.toBeInstanceOf(
      ConflictException,
    );

    expect(tx.presensiSiswa.createMany).not.toHaveBeenCalled();
  });

  it('treats an identical retry as unchanged without duplicate inserts', async () => {
    tx.presensiSiswa.findMany.mockResolvedValue([
      {
        siswa_id: 81,
        status: StatusPresensiSiswa.HADIR,
        note: 'Hadir',
      },
      {
        siswa_id: 82,
        status: StatusPresensiSiswa.IZIN,
        note: null,
      },
    ]);

    const result = await service.saveRoster(identity, dto, now);

    expect(result).toMatchObject({
      created: 0,
      unchanged: 2,
      entry_count: 2,
    });
    expect(tx.presensiSiswa.createMany).not.toHaveBeenCalled();
  });

  it('writes missing entries atomically with tenant, teacher, class, and date scope', async () => {
    const result = await service.saveRoster(identity, dto, now);

    expect(result).toMatchObject({
      created: 2,
      unchanged: 0,
      entry_count: 2,
    });
    expect(tx.$queryRaw).toHaveBeenCalled();
    expect(tx.subjectSchedule.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 12,
          sekolah_id: 10,
          pegawai_id: 7,
        },
      }),
    );
    expect(tx.siswa.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: { in: [81, 82] },
          sekolah_id: 10,
          kelas_id: 3,
          status: StatusSiswa.aktif,
        },
      }),
    );
    expect(tx.presensiSiswa.createMany).toHaveBeenCalledWith({
      data: [
        {
          sekolah_id: 10,
          subject_schedule_id: 12,
          presensi_date: new Date('2026-11-21T00:00:00.000Z'),
          siswa_id: 81,
          status: StatusPresensiSiswa.HADIR,
          note: 'Hadir',
        },
        {
          sekolah_id: 10,
          subject_schedule_id: 12,
          presensi_date: new Date('2026-11-21T00:00:00.000Z'),
          siswa_id: 82,
          status: StatusPresensiSiswa.IZIN,
          note: null,
        },
      ],
      skipDuplicates: true,
    });
  });

  it('lists only classes from the employee schedule scope', async () => {
    prisma.subjectSchedule.findMany.mockResolvedValue([
      {
        ...schedule,
        kelas_id: 3,
        kelas: {
          id: 3,
          name: 'XI IPA 1',
          level: 11,
          _count: { siswa: 2 },
        },
      },
    ]);

    const result = await service.getClasses(identity, now);

    expect(prisma.subjectSchedule.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          sekolah_id: 10,
          pegawai_id: 7,
          kelas: { sekolah_id: 10 },
        }),
      }),
    );
    expect(result.items).toHaveLength(1);
    expect(result.items[0].schedules[0]).toMatchObject({
      id: 12,
      is_scheduled_today: true,
    });
  });

  it('keeps history summaries scoped to the employee and selected class', async () => {
    prisma.subjectSchedule.findFirst.mockResolvedValue({
      kelas: { id: 3, name: 'XI IPA 1', level: 11 },
    });
    prisma.presensiSiswa.findMany.mockResolvedValue([]);
    prisma.presensiSiswa.count.mockResolvedValue(5);
    prisma.presensiSiswa.groupBy.mockResolvedValue([
      {
        status: StatusPresensiSiswa.HADIR,
        _count: { _all: 4 },
      },
      {
        status: StatusPresensiSiswa.IZIN,
        _count: { _all: 1 },
      },
    ]);

    const result = await service.getHistory(
      identity,
      { kelas_id: 3, month: '2026-11', page: 1, limit: 20 },
      now,
    );

    expect(prisma.presensiSiswa.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          sekolah_id: 10,
          subjectSchedule: {
            sekolah_id: 10,
            pegawai_id: 7,
            kelas_id: 3,
          },
        }),
      }),
    );
    expect(result.summary).toMatchObject({
      total_records: 5,
      hadir: 4,
      present_percentage: 80,
      percentage_denominator: 'student_schedule_record',
    });
  });
});
