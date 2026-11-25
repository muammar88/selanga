import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { FindJadwalAbsensiUmumQueryDto } from './dto/find-jadwal-absensi-umum-query.dto';
import { assertValidJadwalDays } from './jadwal-absensi-umum.days';
import {
  normalizeJadwalAbsensiUmumName,
  normalizeJadwalAbsensiUmumSearch,
} from './jadwal-absensi-umum.normalization';
import { JadwalAbsensiUmumService } from './jadwal-absensi-umum.service';
import {
  assertValidJadwalTimeRules,
  getJadwalDuration,
  parseJadwalTime,
} from './jadwal-absensi-umum.time';

const jenis = {
  id: 12,
  name: 'Salat',
  is_active: true,
};

const rawSchedule = (
  day_of_week: number,
  overrides: Record<string, unknown> = {},
) => ({
  id: day_of_week,
  jenis_absensi_umum_id: 12,
  day_of_week,
  name: 'Salat Subuh',
  start_time: '04:30',
  tolerance_minutes: 10,
  end_time: '05:15',
  is_active: true,
  jenisAbsensiUmum: jenis,
  ...overrides,
});

const rawGroup = (
  days: number[] = [1, 2],
  overrides: Record<string, unknown> = {},
) => ({
  id: 1,
  created_at: new Date('2026-11-21T01:00:00.000Z'),
  updated_at: new Date('2026-11-21T02:00:00.000Z'),
  schedules: days.map((day) => rawSchedule(day)),
  ...overrides,
});

describe('Jadwal absensi umum helpers', () => {
  it('normalizes names and searches without changing capitalization', () => {
    expect(normalizeJadwalAbsensiUmumName('  Salat   Subuh ')).toBe(
      'Salat Subuh',
    );
    expect(normalizeJadwalAbsensiUmumSearch('  SALAT   SUBUH ')).toBe(
      'salat subuh',
    );
  });

  it.each([
    ['00:00', 0],
    ['04:30', 270],
    ['23:59', 1439],
  ])('parses strict HH:mm time %s', (value, expected) => {
    expect(parseJadwalTime(value)).toBe(expected);
  });

  it.each(['7:00', '24:00', '12:60', '12:00:00', '2026-11-21T12:00', ''])(
    'rejects non-canonical time %s',
    (value) => {
      expect(parseJadwalTime(value)).toBeNull();
    },
  );

  it('requires the session to end later on the same day', () => {
    expect(getJadwalDuration('23:30', '00:30')).toBeNull();
    expect(getJadwalDuration('10:00', '10:00')).toBeNull();
    expect(getJadwalDuration('10:00', '10:45')).toBe(45);
  });

  it.each([
    ['00:00', '00:00', 0],
    ['10:00', '11:00', 61],
    ['10:00', '11:00', -1],
    ['10:00', '11:00', 1.5],
  ])(
    'rejects invalid session range or tolerance %s-%s with %s minutes',
    (start, end, tolerance) => {
      expect(() => assertValidJadwalTimeRules(start, end, tolerance)).toThrow(
        BadRequestException,
      );
    },
  );

  it('accepts both tolerance boundaries', () => {
    expect(() => assertValidJadwalTimeRules('10:00', '11:00', 0)).not.toThrow();
    expect(() =>
      assertValidJadwalTimeRules('10:00', '11:00', 60),
    ).not.toThrow();
  });

  it('accepts and sorts one to seven unique days', () => {
    expect(assertValidJadwalDays([4, 1, 3])).toEqual([1, 3, 4]);
    expect(assertValidJadwalDays([1])).toEqual([1]);
    expect(assertValidJadwalDays([7, 6, 5, 4, 3, 2, 1])).toEqual([
      1, 2, 3, 4, 5, 6, 7,
    ]);
  });

  it.each([
    { label: 'empty', days: [] },
    { label: 'duplicate', days: [1, 1] },
    { label: 'zero', days: [0] },
    { label: 'eight', days: [8] },
    { label: 'fractional', days: [1.5] },
    { label: 'boolean', days: [true] },
    { label: 'null', days: [null] },
    { label: 'string', days: ['1,2'] },
  ])('rejects invalid day collection: $label', ({ days }) => {
    expect(() => assertValidJadwalDays(days)).toThrow(BadRequestException);
  });
});

describe('JadwalAbsensiUmumService', () => {
  let service: JadwalAbsensiUmumService;

  const mockPrisma = {
    jadwalAbsensiUmumGroup: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    jadwalAbsensiUmum: {
      createMany: jest.fn(),
      updateMany: jest.fn(),
      deleteMany: jest.fn(),
    },
    jenisAbsensiUmum: {
      findFirst: jest.fn(),
    },
    $queryRaw: jest.fn(),
    $transaction: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JadwalAbsensiUmumService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
      ],
    }).compile();

    service = module.get(JadwalAbsensiUmumService);
    jest.clearAllMocks();
    mockPrisma.$transaction.mockImplementation(
      async (operation: (tx: typeof mockPrisma) => unknown) =>
        operation(mockPrisma),
    );
  });

  it('loads IDs, total, and details from one repeatable-read snapshot', async () => {
    mockPrisma.$queryRaw
      .mockResolvedValueOnce([{ id: 1 }])
      .mockResolvedValueOnce([{ total: 11 }]);
    const snapshotFindMany = jest.fn().mockResolvedValue([rawGroup([1, 4])]);
    mockPrisma.jadwalAbsensiUmumGroup.findMany.mockResolvedValue([]);
    mockPrisma.$transaction.mockImplementation(
      async (
        operation: (tx: typeof mockPrisma) => unknown,
        _options?: unknown,
      ) =>
        operation({
          ...mockPrisma,
          jadwalAbsensiUmumGroup: {
            ...mockPrisma.jadwalAbsensiUmumGroup,
            findMany: snapshotFindMany,
          },
        }),
    );
    const query = Object.assign(new FindJadwalAbsensiUmumQueryDto(), {
      search: '  SALAT   SUBUH ',
      day_of_week: 1,
      jenis_absensi_umum_id: 12,
      is_active: false,
      page: 2,
      limit: 5,
    });

    const result = await service.findAll(10, query);

    expect(result.data.total).toBe(11);
    expect(result.data.list[0]).toMatchObject({
      id: 1,
      days_of_week: [1, 4],
      name: 'Salat Subuh',
      jenis_absensi_umum: jenis,
    });
    expect(mockPrisma.$queryRaw).toHaveBeenCalledTimes(2);
    expect(mockPrisma.$queryRaw.mock.calls[0][0].values).toEqual(
      expect.arrayContaining([10, 1, 12, false, '%salat subuh%', 5, 5]),
    );
    expect(mockPrisma.$transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
      maxWait: 5_000,
      timeout: 10_000,
    });
    expect(snapshotFindMany).toHaveBeenCalledWith({
      where: { sekolah_id: 10, id: { in: [1] } },
      select: expect.any(Object),
    });
    expect(mockPrisma.jadwalAbsensiUmumGroup.findMany).not.toHaveBeenCalled();
  });

  it('creates a tenant-owned group and all selected days in one transaction', async () => {
    mockPrisma.jenisAbsensiUmum.findFirst.mockResolvedValue({
      is_active: true,
    });
    mockPrisma.jadwalAbsensiUmumGroup.create.mockResolvedValue({ id: 7 });
    mockPrisma.jadwalAbsensiUmumGroup.findFirst.mockResolvedValue(
      rawGroup([3, 1], {
        id: 7,
        schedules: [rawSchedule(3), rawSchedule(1)],
      }),
    );

    const result = await service.create(10, {
      jenis_absensi_umum_id: 12,
      days_of_week: [3, 1],
      name: '  Salat   Subuh ',
      start_time: '04:30',
      end_time: '05:15',
      is_active: false,
    });

    expect(mockPrisma.$transaction).toHaveBeenCalledTimes(1);
    expect(mockPrisma.jenisAbsensiUmum.findFirst).toHaveBeenCalledWith({
      where: { id: 12, sekolah_id: 10 },
      select: { is_active: true },
    });
    expect(mockPrisma.jadwalAbsensiUmum.createMany).toHaveBeenCalledWith({
      data: [
        {
          sekolah_id: 10,
          group_id: 7,
          day_of_week: 1,
          jenis_absensi_umum_id: 12,
          name: 'Salat Subuh',
          name_normalized: 'salat subuh',
          start_time: '04:30',
          tolerance_minutes: 0,
          end_time: '05:15',
          is_active: false,
        },
        {
          sekolah_id: 10,
          group_id: 7,
          day_of_week: 3,
          jenis_absensi_umum_id: 12,
          name: 'Salat Subuh',
          name_normalized: 'salat subuh',
          start_time: '04:30',
          tolerance_minutes: 0,
          end_time: '05:15',
          is_active: false,
        },
      ],
    });
    expect(result.days_of_week).toEqual([1, 3]);
  });

  it('rejects invalid days before opening a transaction', async () => {
    await expect(
      service.create(10, {
        jenis_absensi_umum_id: 12,
        days_of_week: [1, 1],
        name: 'Salat Subuh',
        start_time: '04:30',
        end_time: '05:15',
      }),
    ).rejects.toThrow(BadRequestException);
    expect(mockPrisma.$transaction).not.toHaveBeenCalled();
    expect(mockPrisma.jadwalAbsensiUmum.createMany).not.toHaveBeenCalled();
  });

  it('rejects an inactive master for create without writing', async () => {
    mockPrisma.jenisAbsensiUmum.findFirst.mockResolvedValue({
      is_active: false,
    });

    await expect(
      service.create(10, {
        jenis_absensi_umum_id: 12,
        days_of_week: [1],
        name: 'Salat Subuh',
        start_time: '04:30',
        end_time: '05:15',
      }),
    ).rejects.toThrow(BadRequestException);
    expect(mockPrisma.jadwalAbsensiUmumGroup.create).not.toHaveBeenCalled();
    expect(mockPrisma.jadwalAbsensiUmum.createMany).not.toHaveBeenCalled();
  });

  it('does not reveal a master belonging to another tenant', async () => {
    mockPrisma.jenisAbsensiUmum.findFirst.mockResolvedValue(null);

    await expect(
      service.create(10, {
        jenis_absensi_umum_id: 99,
        days_of_week: [1],
        name: 'Salat Subuh',
        start_time: '04:30',
        end_time: '05:15',
      }),
    ).rejects.toThrow(NotFoundException);
  });

  it('locks then updates retained days, removes released days, and adds new days', async () => {
    mockPrisma.$queryRaw.mockResolvedValue([{ id: 1 }]);
    mockPrisma.jadwalAbsensiUmumGroup.findFirst
      .mockResolvedValueOnce(rawGroup([1, 2]))
      .mockResolvedValueOnce(rawGroup([2, 3]));

    const result = await service.update(10, 1, {
      jenis_absensi_umum_id: 12,
      days_of_week: [3, 2],
      name: '  Salat Subuh   Akhir ',
      start_time: '04:45',
      tolerance_minutes: 0,
      end_time: '05:15',
      is_active: false,
    });

    expect(mockPrisma.$queryRaw).toHaveBeenCalledTimes(1);
    expect(mockPrisma.jadwalAbsensiUmum.updateMany).toHaveBeenCalledWith({
      where: {
        sekolah_id: 10,
        group_id: 1,
        day_of_week: { in: [2, 3] },
      },
      data: expect.objectContaining({
        name: 'Salat Subuh Akhir',
        tolerance_minutes: 0,
        is_active: false,
      }),
    });
    expect(mockPrisma.jadwalAbsensiUmum.deleteMany).toHaveBeenCalledWith({
      where: {
        sekolah_id: 10,
        group_id: 1,
        day_of_week: { notIn: [2, 3] },
      },
    });
    expect(mockPrisma.jadwalAbsensiUmum.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          group_id: 1,
          day_of_week: 3,
          name: 'Salat Subuh Akhir',
        }),
      ],
    });
    expect(result.days_of_week).toEqual([2, 3]);
  });

  it('retains an inactive original master while allowing other edits', async () => {
    mockPrisma.$queryRaw.mockResolvedValue([{ id: 1 }]);
    mockPrisma.jadwalAbsensiUmumGroup.findFirst
      .mockResolvedValueOnce(
        rawGroup([1], {
          schedules: [
            rawSchedule(1, {
              is_active: false,
              jenisAbsensiUmum: { ...jenis, is_active: false },
            }),
          ],
        }),
      )
      .mockResolvedValueOnce(
        rawGroup([1], {
          schedules: [
            rawSchedule(1, {
              is_active: false,
              jenisAbsensiUmum: { ...jenis, is_active: false },
            }),
          ],
        }),
      );

    const result = await service.update(10, 1, {
      jenis_absensi_umum_id: 12,
      days_of_week: [1],
      name: 'Salat Subuh',
      start_time: '04:30',
      tolerance_minutes: 10,
      end_time: '05:15',
      is_active: false,
    });

    expect(mockPrisma.jenisAbsensiUmum.findFirst).not.toHaveBeenCalled();
    expect(result.jenis_absensi_umum.is_active).toBe(false);
  });

  it('rejects changing to an inactive master', async () => {
    mockPrisma.$queryRaw.mockResolvedValue([{ id: 1 }]);
    mockPrisma.jadwalAbsensiUmumGroup.findFirst.mockResolvedValue(
      rawGroup([1]),
    );
    mockPrisma.jenisAbsensiUmum.findFirst.mockResolvedValue({
      is_active: false,
    });

    await expect(
      service.update(10, 1, {
        jenis_absensi_umum_id: 13,
        days_of_week: [1],
        name: 'Salat Subuh',
        start_time: '04:30',
        tolerance_minutes: 0,
        end_time: '05:15',
        is_active: true,
      }),
    ).rejects.toThrow(BadRequestException);
    expect(mockPrisma.jadwalAbsensiUmum.updateMany).not.toHaveBeenCalled();
  });

  it('maps a duplicate-day constraint to a friendly conflict', async () => {
    mockPrisma.jenisAbsensiUmum.findFirst.mockResolvedValue({
      is_active: true,
    });
    mockPrisma.jadwalAbsensiUmumGroup.create.mockResolvedValue({ id: 7 });
    mockPrisma.jadwalAbsensiUmum.createMany.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('duplicate', {
        code: 'P2002',
        clientVersion: '6.19.2',
      }),
    );

    await expect(
      service.create(10, {
        jenis_absensi_umum_id: 12,
        days_of_week: [1, 2],
        name: 'SALAT SUBUH',
        start_time: '04:30',
        end_time: '05:15',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('scopes detail to the verified tenant and detects inconsistent members', async () => {
    mockPrisma.jadwalAbsensiUmumGroup.findFirst.mockResolvedValueOnce(null);
    await expect(service.findOne(10, 99)).rejects.toThrow(NotFoundException);
    expect(mockPrisma.jadwalAbsensiUmumGroup.findFirst).toHaveBeenCalledWith({
      where: { id: 99, sekolah_id: 10 },
      select: expect.any(Object),
    });

    mockPrisma.jadwalAbsensiUmumGroup.findFirst.mockResolvedValueOnce(
      rawGroup([1, 2], {
        schedules: [rawSchedule(1), rawSchedule(2, { tolerance_minutes: 5 })],
      }),
    );
    await expect(service.findOne(10, 1)).rejects.toThrow(
      InternalServerErrorException,
    );
  });

  it('locks and deletes every member before deleting the group', async () => {
    mockPrisma.$queryRaw.mockResolvedValue([{ id: 1 }]);

    await expect(service.remove(10, 1)).resolves.toEqual({
      message: 'Jadwal absensi umum berhasil dihapus.',
    });
    expect(mockPrisma.jadwalAbsensiUmum.deleteMany).toHaveBeenCalledWith({
      where: { sekolah_id: 10, group_id: 1 },
    });
    expect(mockPrisma.jadwalAbsensiUmumGroup.delete).toHaveBeenCalledWith({
      where: { sekolah_id: 10, id: 1 },
    });
  });
});
