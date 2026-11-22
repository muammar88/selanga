import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { instanceToPlain } from 'class-transformer';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateJadwalMataPelajaranDto } from './dto/create-jadwal-mata-pelajaran.dto';
import { FindJadwalMataPelajaranDto } from './dto/find-jadwal-mata-pelajaran.dto';
import {
  DayEnum,
  SubjectScheduleEntity,
} from './entities/subject-schedule-findAll.entity';
import { JadwalMataPelajaranService } from './jadwal-mata-pelajaran.service';

describe('JadwalMataPelajaranService', () => {
  let service: JadwalMataPelajaranService;
  let prisma: any;
  let tx: any;
  const adminAccess = { role: 'admin', pegawai_id: 1 };
  const teacherAccess = { role: 'pegawai', pegawai_id: 9 };

  const schedule = {
    id: 1,
    sekolah_id: 1,
    tahun_ajaran_id: 2,
    subject_id: 3,
    pegawai_id: 4,
    kelas_id: 5,
    room_id: 6,
    day: DayEnum.SENIN,
    start_time: '08:00',
    end_time: '10:00',
    created_at: new Date('2026-07-01T00:00:00.000Z'),
    updated_at: new Date('2026-07-01T00:00:00.000Z'),
    subject: { name: 'Matematika' },
    pegawai: {
      name: 'Guru Uji',
      photo: null,
      password: 'dummy-employee-password',
    },
    kelas: {
      name: 'X-A',
      _count: { siswa: 20 },
    },
    room: { name: 'Ruang Uji' },
    tahunAjaran: {
      id: 2,
      name: '2026/2027',
      start_date: new Date('2026-07-01T00:00:00.000Z'),
      end_date: new Date('2027-06-30T00:00:00.000Z'),
    },
  };

  const createDto: CreateJadwalMataPelajaranDto = {
    tahun_ajaran_id: 2,
    subject_id: 3,
    pegawai_id: 4,
    kelas_id: 5,
    room_id: 6,
    day: DayEnum.SENIN,
    start_time: '08:00',
    end_time: '10:00',
  };

  beforeEach(async () => {
    tx = {
      $queryRaw: jest.fn().mockResolvedValue([
        {
          id: 1,
          tahun_ajaran_id: 2,
          subject_id: 3,
          pegawai_id: 4,
          kelas_id: 5,
          room_id: 6,
          day: DayEnum.SENIN,
          start_time: '08:00',
          end_time: '10:00',
        },
      ]),
      subjectSchedule: {
        findFirst: jest.fn(),
        findFirstOrThrow: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
        delete: jest.fn(),
      },
      presensiSiswa: {
        count: jest.fn().mockResolvedValue(0),
        findMany: jest.fn().mockResolvedValue([]),
      },
      subject: { findFirst: jest.fn().mockResolvedValue({ id: 3 }) },
      pegawai: { findFirst: jest.fn().mockResolvedValue({ id: 4 }) },
      kelas: { findFirst: jest.fn().mockResolvedValue({ id: 5 }) },
      room: { findFirst: jest.fn().mockResolvedValue({ id: 6 }) },
      tahunAjaran: { findFirstOrThrow: jest.fn() },
    };
    prisma = {
      subjectSchedule: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        count: jest.fn(),
        groupBy: jest.fn(),
      },
      tahunAjaran: { findFirst: jest.fn() },
      kelas: { findFirst: jest.fn(), findMany: jest.fn() },
      subject: { findFirst: jest.fn().mockResolvedValue({ id: 3 }) },
      pegawai: { findFirst: jest.fn().mockResolvedValue({ id: 4 }) },
      room: { findFirst: jest.fn().mockResolvedValue({ id: 6 }) },
      $transaction: jest.fn((callback: (client: any) => unknown) =>
        callback(tx),
      ),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JadwalMataPelajaranService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = module.get(JadwalMataPelajaranService);
  });

  afterEach(() => jest.clearAllMocks());

  it('creates a schedule only after validating tenants and the time range', async () => {
    prisma.tahunAjaran.findFirst.mockResolvedValue({ id: 2 });
    prisma.kelas.findFirst.mockResolvedValue({ id: 5 });
    tx.subjectSchedule.create.mockResolvedValue(schedule);

    const result = await service.create(1, createDto);

    expect(result.data).toBeInstanceOf(SubjectScheduleEntity);
    expect(tx.subjectSchedule.create).toHaveBeenCalledWith({
      data: { sekolah_id: 1, ...createDto },
      include: expect.objectContaining({
        tahunAjaran: expect.any(Object),
      }),
    });
    expect(tx.subjectSchedule.findFirst).toHaveBeenCalledWith({
      where: {
        sekolah_id: 1,
        tahun_ajaran_id: 2,
        kelas_id: 5,
        day: DayEnum.SENIN,
        start_time: { lt: '10:00' },
        end_time: { gt: '08:00' },
      },
      select: {
        start_time: true,
        end_time: true,
        subject: {
          select: {
            name: true,
          },
        },
      },
    });
    const json = JSON.stringify(instanceToPlain(result.data));
    expect(json).not.toContain('dummy-employee-password');
  });

  it('rejects a cross-tenant relation before writing', async () => {
    prisma.room.findFirst.mockResolvedValue(null);
    prisma.tahunAjaran.findFirst.mockResolvedValue({ id: 2 });
    prisma.kelas.findFirst.mockResolvedValue({ id: 5 });

    await expect(service.create(1, createDto)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(tx.subjectSchedule.create).not.toHaveBeenCalled();
  });

  it('rejects an invalid result time before writing', async () => {
    await expect(
      service.create(1, {
        ...createDto,
        start_time: '10:00',
        end_time: '09:00',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(tx.subjectSchedule.create).not.toHaveBeenCalled();
  });

  it('rejects a new schedule whose time overlaps another schedule in the same class and day', async () => {
    prisma.tahunAjaran.findFirst.mockResolvedValue({ id: 2 });
    prisma.kelas.findFirst.mockResolvedValue({ id: 5 });
    tx.subjectSchedule.findFirst.mockResolvedValue({
      start_time: '09:00',
      end_time: '10:30',
      subject: { name: 'Fisika' },
    });

    await expect(service.create(1, createDto)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(tx.subjectSchedule.create).not.toHaveBeenCalled();
  });

  it('filters normal schedules by tenant, year, and class before pagination', async () => {
    prisma.tahunAjaran.findFirst.mockResolvedValue({ id: 2 });
    prisma.kelas.findFirst.mockResolvedValue({ id: 5 });
    prisma.subjectSchedule.findMany.mockResolvedValue([schedule]);
    prisma.subjectSchedule.count.mockResolvedValue(1);
    const query: FindJadwalMataPelajaranDto = {
      tahun_ajaran_id: 2,
      kelas_id: 5,
      page: 1,
      limit: 10,
    };

    const result = await service.findAll(1, query, adminAccess);

    expect(result.data.total).toBe(1);
    expect(prisma.subjectSchedule.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          sekolah_id: 1,
          tahun_ajaran_id: 2,
          kelas_id: 5,
        },
        orderBy: [{ start_time: 'asc' }, { day: 'asc' }, { id: 'asc' }],
        skip: 0,
        take: 10,
      }),
    );
    expect(prisma.subjectSchedule.count).toHaveBeenCalledWith({
      where: {
        sekolah_id: 1,
        tahun_ajaran_id: 2,
        kelas_id: 5,
      },
    });
  });

  it('applies the day filter to both the page and total query', async () => {
    prisma.tahunAjaran.findFirst.mockResolvedValue({ id: 2 });
    prisma.kelas.findFirst.mockResolvedValue({ id: 5 });
    prisma.subjectSchedule.findMany.mockResolvedValue([schedule]);
    prisma.subjectSchedule.count.mockResolvedValue(1);

    await service.findAll(
      1,
      {
        tahun_ajaran_id: 2,
        kelas_id: 5,
        day: DayEnum.SENIN,
        page: 1,
        limit: 10,
      },
      adminAccess,
    );

    const expectedWhere = {
      sekolah_id: 1,
      tahun_ajaran_id: 2,
      kelas_id: 5,
      day: DayEnum.SENIN,
    };
    expect(prisma.subjectSchedule.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expectedWhere }),
    );
    expect(prisma.subjectSchedule.count).toHaveBeenCalledWith({
      where: expectedWhere,
    });
  });

  it('requires a complete context for normal lists', async () => {
    await expect(
      service.findAll(1, { page: 1, limit: 10 }, adminAccess),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.subjectSchedule.findMany).not.toHaveBeenCalled();
  });

  it('lists legacy schedules only through the explicit NULL filter', async () => {
    prisma.subjectSchedule.findMany.mockResolvedValue([]);
    prisma.subjectSchedule.count.mockResolvedValue(0);

    await service.findAll(
      1,
      {
        belum_tahun_ajaran: true,
        page: 1,
        limit: 10,
      },
      adminAccess,
    );

    expect(prisma.subjectSchedule.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { sekolah_id: 1, tahun_ajaran_id: null },
      }),
    );
  });

  it('does not mix a normal day filter into legacy queries', async () => {
    prisma.subjectSchedule.findMany.mockResolvedValue([]);
    prisma.subjectSchedule.count.mockResolvedValue(0);

    await service.findAll(
      1,
      {
        belum_tahun_ajaran: true,
        day: DayEnum.SENIN,
        page: 1,
        limit: 10,
      },
      adminAccess,
    );

    expect(prisma.subjectSchedule.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { sekolah_id: 1, tahun_ajaran_id: null },
      }),
    );
  });

  it('updates a schedule without attendance and validates the merged time range', async () => {
    tx.subjectSchedule.update.mockResolvedValue({
      ...schedule,
      day: DayEnum.SELASA,
    });

    const result = await service.update(1, 1, {
      day: DayEnum.SELASA,
    });

    expect(result.data.day).toBe(DayEnum.SELASA);
    expect(tx.$queryRaw).toHaveBeenCalled();
    expect(tx.presensiSiswa.count).toHaveBeenCalledWith({
      where: { sekolah_id: 1, subject_schedule_id: 1 },
    });
    expect(tx.subjectSchedule.findFirst).toHaveBeenCalledWith({
      where: {
        sekolah_id: 1,
        tahun_ajaran_id: 2,
        kelas_id: 5,
        day: DayEnum.SELASA,
        start_time: { lt: '10:00' },
        end_time: { gt: '08:00' },
        id: { not: 1 },
      },
      select: {
        start_time: true,
        end_time: true,
        subject: {
          select: {
            name: true,
          },
        },
      },
    });
  });

  it('rejects an edited time that overlaps another schedule', async () => {
    tx.subjectSchedule.findFirst.mockResolvedValue({
      start_time: '09:30',
      end_time: '11:00',
      subject: { name: 'Fisika' },
    });

    await expect(
      service.update(1, 1, {
        start_time: '09:45',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(tx.subjectSchedule.update).not.toHaveBeenCalled();
  });

  it('protects the meaning and deletion of schedules with attendance', async () => {
    tx.presensiSiswa.count.mockResolvedValue(2);

    await expect(
      service.update(1, 1, { start_time: '09:00' }),
    ).rejects.toBeInstanceOf(ConflictException);
    await expect(service.remove(1, 1)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(tx.subjectSchedule.update).not.toHaveBeenCalled();
    expect(tx.subjectSchedule.delete).not.toHaveBeenCalled();
  });

  it('assigns a year in place after checking attendance dates', async () => {
    tx.$queryRaw.mockResolvedValue([
      {
        id: 1,
        tahun_ajaran_id: null,
        subject_id: 3,
        pegawai_id: 4,
        kelas_id: 5,
        room_id: 6,
        day: DayEnum.SENIN,
        start_time: '08:00',
        end_time: '10:00',
      },
    ]);
    tx.tahunAjaran.findFirstOrThrow.mockResolvedValue({
      id: 2,
      name: '2026/2027',
      start_date: new Date('2026-07-01T00:00:00.000Z'),
      end_date: new Date('2027-06-30T00:00:00.000Z'),
    });
    tx.subjectSchedule.updateMany.mockResolvedValue({ count: 1 });
    tx.subjectSchedule.findFirstOrThrow.mockResolvedValue(schedule);

    const result = await service.assignAcademicYear(1, 1, {
      tahun_ajaran_id: 2,
    });

    expect(result.data.tahun_ajaran_id).toBe(2);
    expect(tx.$queryRaw.mock.invocationCallOrder[0]).toBeLessThan(
      tx.tahunAjaran.findFirstOrThrow.mock.invocationCallOrder[0],
    );
    expect(tx.subjectSchedule.updateMany).toHaveBeenCalledWith({
      where: {
        id: 1,
        sekolah_id: 1,
        tahun_ajaran_id: null,
      },
      data: { tahun_ajaran_id: 2 },
    });
  });

  it('rejects assigning a year when attendance falls outside its range', async () => {
    tx.$queryRaw.mockResolvedValue([
      {
        id: 1,
        tahun_ajaran_id: null,
        subject_id: 3,
        pegawai_id: 4,
        kelas_id: 5,
        room_id: 6,
        day: DayEnum.SENIN,
        start_time: '08:00',
        end_time: '10:00',
      },
    ]);
    tx.tahunAjaran.findFirstOrThrow.mockResolvedValue({
      id: 2,
      name: '2026/2027',
      start_date: new Date('2026-07-01T00:00:00.000Z'),
      end_date: new Date('2027-06-30T00:00:00.000Z'),
    });
    tx.presensiSiswa.count.mockResolvedValue(1);
    tx.presensiSiswa.findMany.mockResolvedValue([
      { presensi_date: new Date('2025-06-30T00:00:00.000Z') },
    ]);

    await expect(
      service.assignAcademicYear(1, 1, { tahun_ajaran_id: 2 }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(tx.subjectSchedule.updateMany).not.toHaveBeenCalled();
  });

  it('returns not found for a schedule outside the tenant', async () => {
    tx.$queryRaw.mockResolvedValue([]);
    await expect(service.remove(99, 1)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('forces employee reads to their own schedule ownership', async () => {
    prisma.tahunAjaran.findFirst.mockResolvedValue({ id: 2 });
    prisma.kelas.findFirst.mockResolvedValue({ id: 5 });
    prisma.subjectSchedule.findMany.mockResolvedValue([]);
    prisma.subjectSchedule.count.mockResolvedValue(0);
    prisma.subjectSchedule.findFirst.mockResolvedValue(null);

    await service.findAll(
      1,
      {
        tahun_ajaran_id: 2,
        kelas_id: 5,
        pegawai_id: 999,
        page: 1,
        limit: 10,
      },
      teacherAccess,
    );
    await expect(service.findOne(1, 1, teacherAccess)).rejects.toBeInstanceOf(
      NotFoundException,
    );

    expect(prisma.subjectSchedule.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          sekolah_id: 1,
          tahun_ajaran_id: 2,
          kelas_id: 5,
          pegawai_id: 9,
        }),
      }),
    );
    expect(prisma.subjectSchedule.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 1, sekolah_id: 1, pegawai_id: 9 },
      }),
    );
  });

  it('returns complete class coverage with year-scoped aggregate counts', async () => {
    prisma.tahunAjaran.findFirst.mockResolvedValue({ id: 2 });
    prisma.kelas.findMany.mockResolvedValue([
      { id: 5, name: 'X-A', level: 10 },
      { id: 8, name: 'XI-A', level: 11 },
    ]);
    prisma.subjectSchedule.groupBy.mockResolvedValue([
      { kelas_id: 5, day: DayEnum.SENIN, _count: { _all: 2 } },
      { kelas_id: 5, day: DayEnum.SELASA, _count: { _all: 1 } },
      { kelas_id: 999, day: DayEnum.RABU, _count: { _all: 3 } },
    ]);

    const result = await service.findDaySummary(1, {
      tahun_ajaran_id: 2,
    });

    expect(result.data.classes).toHaveLength(2);
    expect(result.data.counts).toEqual([
      { kelas_id: 5, day: DayEnum.SENIN, count: 2 },
      { kelas_id: 5, day: DayEnum.SELASA, count: 1 },
    ]);
    expect(prisma.kelas.findMany).toHaveBeenCalledWith({
      where: { sekolah_id: 1 },
      select: { id: true, name: true, level: true },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });
    expect(prisma.subjectSchedule.groupBy).toHaveBeenCalledWith({
      by: ['kelas_id', 'day'],
      where: { sekolah_id: 1, tahun_ajaran_id: 2 },
      _count: { _all: true },
    });
  });

  it('rejects a summary year that belongs to another tenant', async () => {
    prisma.tahunAjaran.findFirst.mockResolvedValue(null);

    await expect(
      service.findDaySummary(1, { tahun_ajaran_id: 2 }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.kelas.findMany).not.toHaveBeenCalled();
  });
});
