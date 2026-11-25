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
    tahun_ajaran_id: 4,
    day: 'sabtu',
    start_time: '08:00',
    end_time: '09:30',
    subject: { name: 'Matematika' },
    kelas: { id: 3, name: 'XI IPA 1' },
    room: { name: 'Ruang 4' },
    tahunAjaran: {
      id: 4,
      name: '2026/2027',
      start_date: new Date('2026-07-01T00:00:00.000Z'),
      end_date: new Date('2027-06-30T00:00:00.000Z'),
    },
  };
  const tx = {
    $queryRaw: jest.fn(),
    sekolah: { findUnique: jest.fn() },
    tahunAjaran: { findMany: jest.fn(), findFirst: jest.fn() },
    subjectSchedule: { findFirst: jest.fn() },
    siswa: { findMany: jest.fn(), findFirst: jest.fn() },
    presensiSiswa: {
      findMany: jest.fn(),
      createMany: jest.fn(),
      count: jest.fn(),
      groupBy: jest.fn(),
      findFirst: jest.fn(),
    },
    presensiSiswaUmum: {
      createMany: jest.fn(),
      findFirst: jest.fn(),
    },
    jenisAbsensiUmum: { findFirst: jest.fn() },
    jadwalAbsensiUmum: { findFirst: jest.fn() },
  };
  const prisma = {
    sekolah: { findFirst: jest.fn(), findUnique: jest.fn() },
    tahunAjaran: { findMany: jest.fn(), findFirst: jest.fn() },
    subjectSchedule: { findMany: jest.fn(), findFirst: jest.fn() },
    siswa: { findMany: jest.fn(), count: jest.fn() },
    presensiSiswa: {
      findMany: jest.fn(),
      count: jest.fn(),
      groupBy: jest.fn(),
    },
    presensiSiswaUmum: {
      findMany: jest.fn(),
      count: jest.fn(),
      groupBy: jest.fn(),
    },
    jenisAbsensiUmum: { findMany: jest.fn() },
    pegawai: { findFirst: jest.fn() },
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
    prisma.sekolah.findUnique.mockResolvedValue({
      timezone: 'Asia/Jakarta',
    });
    prisma.tahunAjaran.findMany.mockResolvedValue([
      {
        id: 4,
        name: '2026/2027',
        start_date: new Date('2026-07-01T00:00:00.000Z'),
        end_date: new Date('2027-06-30T00:00:00.000Z'),
      },
    ]);
    prisma.$transaction.mockImplementation(
      (callback: (client: typeof tx) => unknown) => callback(tx),
    );
    tx.$queryRaw.mockResolvedValue([{ id: 12 }]);
    tx.sekolah.findUnique.mockResolvedValue({ timezone: 'Asia/Jakarta' });
    tx.tahunAjaran.findMany.mockResolvedValue([
      {
        id: 4,
        name: '2026/2027',
        start_date: new Date('2026-07-01T00:00:00.000Z'),
        end_date: new Date('2027-06-30T00:00:00.000Z'),
      },
    ]);
    tx.subjectSchedule.findFirst.mockResolvedValue(schedule);
    tx.siswa.findMany.mockResolvedValue([{ id: 81 }, { id: 82 }]);
    tx.siswa.findFirst.mockResolvedValue(null);
    tx.presensiSiswa.findMany.mockResolvedValue([]);
    tx.presensiSiswa.createMany.mockResolvedValue({ count: 2 });
    tx.presensiSiswaUmum.createMany.mockResolvedValue({ count: 1 });
    tx.presensiSiswaUmum.findFirst.mockResolvedValue(null);
    tx.jenisAbsensiUmum.findFirst.mockResolvedValue({
      id: 21,
      name: 'Apel Pagi',
    });
    tx.jadwalAbsensiUmum.findFirst.mockResolvedValue({ id: 99 });
    prisma.jenisAbsensiUmum.findMany.mockResolvedValue([]);
    prisma.presensiSiswaUmum.findMany.mockResolvedValue([]);
    prisma.presensiSiswaUmum.count.mockResolvedValue(0);
    prisma.presensiSiswaUmum.groupBy.mockResolvedValue([]);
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
          scanned_at: now,
          recorded_by_pegawai_id: 7,
        },
        {
          sekolah_id: 10,
          subject_schedule_id: 12,
          presensi_date: new Date('2026-11-21T00:00:00.000Z'),
          siswa_id: 82,
          status: StatusPresensiSiswa.IZIN,
          note: null,
          scanned_at: now,
          recorded_by_pegawai_id: 7,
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
          tahun_ajaran_id: 4,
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

  it('keeps historical classes available without a current-year filter', async () => {
    prisma.subjectSchedule.findMany.mockResolvedValue([
      { kelas: { id: 3, name: 'XI IPA 1', level: 11 } },
      { kelas: { id: 4, name: 'X IPA 2', level: 10 } },
      { kelas: { id: 3, name: 'XI IPA 1', level: 11 } },
    ]);

    const result = await service.getHistoryClasses(identity, now);

    expect(prisma.subjectSchedule.findMany).toHaveBeenCalledWith({
      where: {
        sekolah_id: 10,
        pegawai_id: 7,
        kelas: { sekolah_id: 10 },
        subject: { sekolah_id: 10 },
        room: { sekolah_id: 10 },
      },
      select: {
        kelas: {
          select: {
            id: true,
            name: true,
            level: true,
          },
        },
      },
    });
    expect(result.items).toEqual([
      { id: 4, name: 'X IPA 2', level: 10, schedules: [] },
      { id: 3, name: 'XI IPA 1', level: 11, schedules: [] },
    ]);
  });

  it('loads every school academic year without querying teacher schedules', async () => {
    prisma.tahunAjaran.findMany.mockResolvedValue([
      {
        id: 3,
        name: '2025/2026',
        start_date: new Date('2025-07-01T00:00:00.000Z'),
        end_date: new Date('2026-06-30T00:00:00.000Z'),
        active: false,
      },
      {
        id: 4,
        name: '2026/2027',
        start_date: new Date('2026-07-01T00:00:00.000Z'),
        end_date: new Date('2027-06-30T00:00:00.000Z'),
        active: true,
      },
    ]);

    const result = await service.getHistoryOptions(identity, now);

    expect(prisma.tahunAjaran.findMany).toHaveBeenCalledWith({
      where: { sekolah_id: 10 },
      orderBy: [{ start_date: 'desc' }, { id: 'desc' }],
      select: {
        id: true,
        name: true,
        start_date: true,
        end_date: true,
        active: true,
      },
    });
    expect(prisma.subjectSchedule.findMany).not.toHaveBeenCalled();
    expect(result.academic_years).toEqual([
      {
        id: 3,
        name: '2025/2026',
        start_date: '2025-07-01',
        end_date: '2026-06-30',
        active: false,
      },
      {
        id: 4,
        name: '2026/2027',
        start_date: '2026-07-01',
        end_date: '2027-06-30',
        active: true,
      },
    ]);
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

  it('rejects new attendance for a legacy or out-of-period schedule', async () => {
    tx.subjectSchedule.findFirst.mockResolvedValue({
      ...schedule,
      tahun_ajaran_id: null,
      tahunAjaran: null,
    });

    await expect(service.saveRoster(identity, dto, now)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(tx.presensiSiswa.createMany).not.toHaveBeenCalled();
  });

  it('lists general types scheduled today and only the employee schedules for today', async () => {
    prisma.jenisAbsensiUmum.findMany.mockResolvedValue([
      { id: 21, name: 'Apel Pagi', description: null },
    ]);
    prisma.subjectSchedule.findMany.mockResolvedValue([
      {
        ...schedule,
        day: 'sabtu',
        subject: { name: 'Matematika' },
        kelas: { id: 3, name: 'XI IPA 1' },
        room: { name: 'Ruang 4' },
      },
    ]);

    const result = await service.getScanOptions(identity, now);

    expect(prisma.jenisAbsensiUmum.findMany).toHaveBeenCalledWith({
      where: {
        sekolah_id: 10,
        is_active: true,
        jadwalAbsensiUmum: {
          some: {
            sekolah_id: 10,
            day_of_week: 6,
            is_active: true,
          },
        },
      },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      select: { id: true, name: true, description: true },
    });
    expect(prisma.subjectSchedule.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          sekolah_id: 10,
          pegawai_id: 7,
          tahun_ajaran_id: 4,
          day: 'sabtu',
        }),
      }),
    );
    expect(result.general_types).toEqual([
      { id: 21, name: 'Apel Pagi', description: null },
    ]);
    expect(result.subject_schedules[0].label).toContain(
      'Matematika • XI IPA 1 • 08:00–09:30',
    );
  });

  it('maps Monday to day 1 and Sunday to day 7 using the school date', async () => {
    await service.getScanOptions(
      identity,
      new Date('2026-11-16T01:00:00.000Z'),
    );
    expect(prisma.jenisAbsensiUmum.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          jadwalAbsensiUmum: {
            some: {
              sekolah_id: 10,
              day_of_week: 1,
              is_active: true,
            },
          },
        }),
      }),
    );

    const sundayResult = await service.getScanOptions(
      identity,
      new Date('2026-11-21T17:30:00.000Z'),
    );
    expect(prisma.jenisAbsensiUmum.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          jadwalAbsensiUmum: {
            some: {
              sekolah_id: 10,
              day_of_week: 7,
              is_active: true,
            },
          },
        }),
      }),
    );
    expect(sundayResult).toMatchObject({
      date: '2026-11-22',
      weekday: 'Minggu',
    });
  });

  it('keeps subject options available when no general schedule matches today', async () => {
    prisma.subjectSchedule.findMany.mockResolvedValue([
      {
        ...schedule,
        subject: { name: 'Matematika' },
        kelas: { id: 3, name: 'XI IPA 1' },
        room: { name: 'Ruang 4' },
      },
    ]);

    const result = await service.getScanOptions(identity, now);

    expect(result.general_types).toEqual([]);
    expect(result.subject_schedules).toHaveLength(1);
  });

  it('blocks every scan when no academic year is active', async () => {
    prisma.tahunAjaran.findMany.mockResolvedValue([]);
    tx.tahunAjaran.findMany.mockResolvedValue([]);

    await expect(
      service.scanStudent(
        identity,
        {
          category: 'umum' as never,
          academic_year_id: 4,
          date: '2026-11-21',
          jenis_absensi_umum_id: 21,
          qr_payload: 'selanga:student:v1:11111111-1111-4111-8111-111111111111',
        },
        now,
      ),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(tx.presensiSiswaUmum.createMany).not.toHaveBeenCalled();
    expect(tx.presensiSiswa.createMany).not.toHaveBeenCalled();
  });

  it('records a general scan as present with server-owned context', async () => {
    tx.siswa.findFirst.mockResolvedValue({
      id: 81,
      name: 'Siti Aminah',
      nis: '081',
      kelas: { id: 3, name: 'XI IPA 1' },
    });
    const savedAt = new Date('2026-11-21T01:05:00.000Z');
    tx.presensiSiswaUmum.findFirst.mockResolvedValue({
      id: 31,
      status: StatusPresensiSiswa.HADIR,
      scanned_at: savedAt,
      class_name_at_scan: 'XI IPA 1',
      class_snapshot_available: true,
    });

    const result = await service.scanStudent(
      identity,
      {
        category: 'umum' as never,
        academic_year_id: 4,
        date: '2026-11-21',
        jenis_absensi_umum_id: 21,
        qr_payload: 'selanga:student:v1:11111111-1111-4111-8111-111111111111',
      },
      now,
    );

    expect(result).toMatchObject({
      outcome: 'tercatat',
      category: 'umum',
      siswa: { id: 81, name: 'Siti Aminah' },
      status: StatusPresensiSiswa.HADIR,
      attendance_context: {
        jenis_absensi_umum: { id: 21, name: 'Apel Pagi' },
      },
    });
    expect(tx.jadwalAbsensiUmum.findFirst).toHaveBeenCalledWith({
      where: {
        sekolah_id: 10,
        jenis_absensi_umum_id: 21,
        day_of_week: 6,
        is_active: true,
      },
      select: { id: true },
    });
    expect(tx.presensiSiswaUmum.createMany).toHaveBeenCalledWith({
      data: [
        {
          sekolah_id: 10,
          siswa_id: 81,
          tahun_ajaran_id: 4,
          jenis_absensi_umum_id: 21,
          presensi_date: new Date('2026-11-21T00:00:00.000Z'),
          status: StatusPresensiSiswa.HADIR,
          scanned_at: now,
          recorded_by_pegawai_id: 7,
          class_name_at_scan: 'XI IPA 1',
          class_snapshot_available: true,
        },
      ],
      skipDuplicates: true,
    });
  });

  it('rejects an active general type without a schedule today before any write', async () => {
    tx.jadwalAbsensiUmum.findFirst.mockResolvedValue(null);

    await expect(
      service.scanStudent(
        identity,
        {
          category: 'umum' as never,
          academic_year_id: 4,
          date: '2026-11-21',
          jenis_absensi_umum_id: 21,
          qr_payload: 'selanga:student:v1:11111111-1111-4111-8111-111111111111',
        },
        now,
      ),
    ).rejects.toMatchObject({
      status: 409,
      message:
        'Jadwal absensi umum tidak tersedia hari ini atau sudah berubah. Muat ulang pilihan absensi.',
    });

    expect(tx.siswa.findFirst).not.toHaveBeenCalled();
    expect(tx.presensiSiswaUmum.createMany).not.toHaveBeenCalled();
  });

  it('returns already recorded without overwriting the first scan', async () => {
    tx.siswa.findFirst.mockResolvedValue({
      id: 81,
      name: 'Siti Aminah',
      nis: '081',
      kelas: { id: 3, name: 'XI IPA 1' },
    });
    tx.presensiSiswaUmum.createMany.mockResolvedValue({ count: 0 });
    tx.presensiSiswaUmum.findFirst.mockResolvedValue({
      id: 31,
      status: StatusPresensiSiswa.HADIR,
      scanned_at: new Date('2026-11-21T00:01:00.000Z'),
      class_name_at_scan: 'XI IPA 1',
      class_snapshot_available: true,
    });

    const result = await service.scanStudent(
      identity,
      {
        category: 'umum' as never,
        academic_year_id: 4,
        date: '2026-11-21',
        jenis_absensi_umum_id: 21,
        qr_payload: 'selanga:student:v1:11111111-1111-4111-8111-111111111111',
      },
      now,
    );

    expect(result.outcome).toBe('sudah_tercatat');
    expect(result.recorded_at).toBe('2026-11-21T00:01:00.000Z');
    expect(tx.presensiSiswaUmum.createMany).toHaveBeenCalledTimes(1);
  });

  it('does not overwrite a non-present general attendance status', async () => {
    tx.siswa.findFirst.mockResolvedValue({
      id: 81,
      name: 'Siti Aminah',
      nis: '081',
      kelas: { id: 3, name: 'XI IPA 1' },
    });
    tx.presensiSiswaUmum.createMany.mockResolvedValue({ count: 0 });
    tx.presensiSiswaUmum.findFirst.mockResolvedValue({
      id: 31,
      status: StatusPresensiSiswa.IZIN,
      scanned_at: new Date('2026-11-21T00:01:00.000Z'),
      class_name_at_scan: 'XI IPA 1',
      class_snapshot_available: true,
    });

    await expect(
      service.scanStudent(
        identity,
        {
          category: 'umum' as never,
          academic_year_id: 4,
          date: '2026-11-21',
          jenis_absensi_umum_id: 21,
          qr_payload: 'selanga:student:v1:11111111-1111-4111-8111-111111111111',
        },
        now,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(tx.presensiSiswaUmum.createMany).toHaveBeenCalledTimes(1);
  });

  it('rejects a stale academic-year context before inserting', async () => {
    tx.tahunAjaran.findMany.mockResolvedValue([
      {
        id: 5,
        name: 'Tahun Pengganti',
        start_date: new Date('2026-08-01T00:00:00.000Z'),
        end_date: new Date('2027-06-30T00:00:00.000Z'),
      },
    ]);

    await expect(
      service.scanStudent(
        identity,
        {
          category: 'umum' as never,
          academic_year_id: 4,
          date: '2026-11-21',
          jenis_absensi_umum_id: 21,
          qr_payload: 'selanga:student:v1:11111111-1111-4111-8111-111111111111',
        },
        now,
      ),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(tx.presensiSiswaUmum.createMany).not.toHaveBeenCalled();
    expect(tx.presensiSiswa.createMany).not.toHaveBeenCalled();
  });

  it('rejects a stale school date before opening a transaction', async () => {
    await expect(
      service.scanStudent(
        identity,
        {
          category: 'umum' as never,
          academic_year_id: 4,
          date: '2026-11-20',
          jenis_absensi_umum_id: 21,
          qr_payload: 'selanga:student:v1:11111111-1111-4111-8111-111111111111',
        },
        now,
      ),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('returns no recorded time for a legacy attendance row', async () => {
    tx.siswa.findFirst.mockResolvedValue({
      id: 81,
      name: 'Siti Aminah',
      nis: '081',
      kelas: { id: 3, name: 'XI IPA 1' },
    });
    tx.presensiSiswa.createMany.mockResolvedValue({ count: 0 });
    tx.presensiSiswa.findFirst.mockResolvedValue({
      id: 71,
      status: StatusPresensiSiswa.HADIR,
      scanned_at: null,
    });

    const result = await service.scanStudent(
      identity,
      {
        category: 'mata_pelajaran' as never,
        academic_year_id: 4,
        date: '2026-11-21',
        subject_schedule_id: 12,
        qr_payload: 'selanga:student:v1:11111111-1111-4111-8111-111111111111',
      },
      now,
    );

    expect(result).toMatchObject({
      outcome: 'sudah_tercatat',
      recorded_at: null,
      recorded_time: null,
      recorded_time_available: false,
    });
  });

  it('rejects malformed QR before opening a write transaction', async () => {
    await expect(
      service.scanStudent(
        identity,
        {
          category: 'umum' as never,
          academic_year_id: 4,
          date: '2026-11-21',
          jenis_absensi_umum_id: 21,
          qr_payload: '81',
        },
        now,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('reads general history by school and month with scan metadata', async () => {
    prisma.presensiSiswaUmum.findMany.mockResolvedValue([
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
          kelas: { id: 3, name: 'XI IPA 1' },
        },
        jenisAbsensiUmum: { id: 21, name: 'Apel Pagi' },
        tahunAjaran: {
          id: 4,
          name: '2026/2027',
          start_date: new Date('2026-07-01T00:00:00.000Z'),
          end_date: new Date('2027-06-30T00:00:00.000Z'),
        },
        recordedByPegawai: { id: 7, name: 'Guru A' },
      },
    ]);
    prisma.presensiSiswaUmum.count.mockResolvedValue(1);
    prisma.presensiSiswaUmum.groupBy.mockResolvedValue([
      {
        status: StatusPresensiSiswa.HADIR,
        _count: { _all: 1 },
      },
    ]);

    const result = await service.getGeneralHistory(
      identity,
      { month: '2026-11', page: 1, limit: 20 },
      now,
    );

    expect(prisma.presensiSiswaUmum.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          sekolah_id: 10,
          presensi_date: {
            gte: new Date('2026-11-01T00:00:00.000Z'),
            lte: new Date('2026-11-30T00:00:00.000Z'),
          },
        },
      }),
    );
    expect(result.items[0]).toMatchObject({
      category: 'umum',
      siswa: { name: 'Siti Aminah' },
      jenis_absensi_umum: { name: 'Apel Pagi' },
      recorded_time: '08:05',
      label: 'Apel Pagi • XI IPA 1',
      class_at_scan: {
        available: true,
        name: 'XI IPA 1',
        display_name: 'XI IPA 1',
      },
    });
    expect(result.summary).toMatchObject({
      total_records: 1,
      hadir: 1,
      present_percentage: 100,
      percentage_denominator: 'student_general_record',
    });
  });

  it('returns subject scan time, recorder, and schedule academic year without inventing legacy time', async () => {
    prisma.subjectSchedule.findFirst.mockResolvedValue({
      kelas: { id: 3, name: 'XI IPA 1', level: 11 },
    });
    prisma.presensiSiswa.findMany.mockResolvedValue([
      {
        id: 71,
        presensi_date: new Date('2026-11-21T00:00:00.000Z'),
        status: StatusPresensiSiswa.HADIR,
        note: null,
        scanned_at: null,
        siswa: { id: 81, name: 'Siti Aminah', nis: '081' },
        recordedByPegawai: null,
        subjectSchedule: {
          ...schedule,
          subject: { name: 'Matematika' },
          kelas: { id: 3, name: 'XI IPA 1' },
          room: { name: 'Ruang 4' },
        },
      },
    ]);
    prisma.presensiSiswa.count.mockResolvedValue(1);
    prisma.presensiSiswa.groupBy.mockResolvedValue([
      { status: StatusPresensiSiswa.HADIR, _count: { _all: 1 } },
    ]);

    const result = await service.getHistory(
      identity,
      { kelas_id: 3, month: '2026-11', page: 1, limit: 20 },
      now,
    );

    expect(result.items[0]).toMatchObject({
      recorded_at: null,
      recorded_time: null,
      recorded_time_available: false,
      recorded_by: null,
      subject_schedule: {
        tahun_ajaran: {
          id: 4,
          name: '2026/2027',
        },
      },
    });
  });

  it('filters both history categories by an academic year owned by the school', async () => {
    prisma.tahunAjaran.findFirst.mockResolvedValue({ id: 3 });
    prisma.presensiSiswaUmum.findMany.mockResolvedValue([]);
    prisma.presensiSiswaUmum.count.mockResolvedValue(0);
    prisma.presensiSiswaUmum.groupBy.mockResolvedValue([]);

    const result = await service.getGeneralHistory(
      identity,
      {
        month: '2026-11',
        tahun_ajaran_id: 3,
        page: 1,
        limit: 20,
      },
      now,
    );

    expect(prisma.tahunAjaran.findFirst).toHaveBeenCalledWith({
      where: { id: 3, sekolah_id: 10 },
      select: { id: true },
    });
    expect(prisma.presensiSiswaUmum.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          sekolah_id: 10,
          tahun_ajaran_id: 3,
        }),
      }),
    );
    expect(result.summary.present_percentage).toBeNull();
  });

  it('rejects an academic-year filter from another tenant', async () => {
    prisma.tahunAjaran.findFirst.mockResolvedValue(null);

    await expect(
      service.getGeneralHistory(
        identity,
        {
          month: '2026-11',
          tahun_ajaran_id: 99,
          page: 1,
          limit: 20,
        },
        now,
      ),
    ).rejects.toThrow('Tahun ajaran tidak tersedia pada sekolah ini');
    expect(prisma.presensiSiswaUmum.findMany).not.toHaveBeenCalled();
  });

  it('formats scan time in the school timezone without shifting attendance date', async () => {
    prisma.sekolah.findFirst.mockResolvedValue({
      id: 10,
      uuid: identity.sekolah_uuid,
      timezone: 'Asia/Jayapura',
      name: 'Sekolah A',
    });
    prisma.presensiSiswaUmum.findMany.mockResolvedValue([
      {
        id: 33,
        presensi_date: new Date('2026-11-21T00:00:00.000Z'),
        status: StatusPresensiSiswa.HADIR,
        scanned_at: new Date('2026-11-21T01:05:00.000Z'),
        class_name_at_scan: null,
        class_snapshot_available: true,
        siswa: {
          id: 81,
          name: 'Siti Aminah',
          nis: '081',
          kelas: null,
        },
        jenisAbsensiUmum: { id: 21, name: 'Apel Pagi' },
        tahunAjaran: {
          id: 4,
          name: '2026/2027',
          start_date: new Date('2026-07-01T00:00:00.000Z'),
          end_date: new Date('2027-06-30T00:00:00.000Z'),
        },
        recordedByPegawai: { id: 7, name: 'Guru A' },
      },
    ]);
    prisma.presensiSiswaUmum.count.mockResolvedValue(1);
    prisma.presensiSiswaUmum.groupBy.mockResolvedValue([
      { status: StatusPresensiSiswa.HADIR, _count: { _all: 1 } },
    ]);

    const result = await service.getGeneralHistory(
      identity,
      { month: '2026-11', page: 1, limit: 20 },
      now,
    );

    expect(result.items[0]).toMatchObject({
      date: '2026-11-21',
      recorded_time: '10:05',
      class_at_scan: {
        available: true,
        name: null,
        display_name: 'Tanpa kelas saat scan',
      },
    });
  });
});
