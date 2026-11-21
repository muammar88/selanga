import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { FindJadwalAbsensiUmumQueryDto } from './dto/find-jadwal-absensi-umum-query.dto';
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

const rawItem = (overrides: Record<string, unknown> = {}) => ({
  id: 1,
  jenis_absensi_umum_id: 12,
  day_of_week: 1,
  name: 'Salat Subuh',
  start_time: '04:30',
  tolerance_minutes: 10,
  end_time: '05:15',
  is_active: true,
  created_at: new Date('2026-11-21T01:00:00.000Z'),
  updated_at: new Date('2026-11-21T02:00:00.000Z'),
  jenisAbsensiUmum: {
    id: 12,
    name: 'Salat',
    is_active: true,
  },
  ...overrides,
});

describe('Jadwal absensi umum helpers', () => {
  it('normalizes session names and searches without changing capitalization', () => {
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
});

describe('JadwalAbsensiUmumService', () => {
  let service: JadwalAbsensiUmumService;

  const mockPrisma = {
    jadwalAbsensiUmum: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      count: jest.fn(),
      update: jest.fn(),
      deleteMany: jest.fn(),
    },
    jenisAbsensiUmum: {
      findFirst: jest.fn(),
    },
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

  it('scopes, searches both display names, filters, orders, and paginates', async () => {
    mockPrisma.jadwalAbsensiUmum.findMany.mockResolvedValue([rawItem()]);
    mockPrisma.jadwalAbsensiUmum.count.mockResolvedValue(11);
    const query = Object.assign(new FindJadwalAbsensiUmumQueryDto(), {
      search: '  SALAT   SUBUH ',
      day_of_week: 1,
      jenis_absensi_umum_id: 12,
      is_active: false,
      page: 2,
      limit: 5,
    });

    const result = await service.findAll(10, query);
    const findManyArgs = mockPrisma.jadwalAbsensiUmum.findMany.mock.calls[0][0];
    const countArgs = mockPrisma.jadwalAbsensiUmum.count.mock.calls[0][0];

    expect(result.data.total).toBe(11);
    expect(result.data.list[0]).toMatchObject({
      id: 1,
      name: 'Salat Subuh',
      jenis_absensi_umum: {
        id: 12,
        name: 'Salat',
        is_active: true,
      },
    });
    expect(findManyArgs).toMatchObject({
      where: {
        sekolah_id: 10,
        day_of_week: 1,
        jenis_absensi_umum_id: 12,
        is_active: false,
        OR: [
          { name_normalized: { contains: 'salat subuh' } },
          {
            jenisAbsensiUmum: {
              name_normalized: { contains: 'salat subuh' },
            },
          },
        ],
      },
      orderBy: [
        { day_of_week: 'asc' },
        { start_time: 'asc' },
        { name: 'asc' },
        { id: 'asc' },
      ],
      skip: 5,
      take: 5,
    });
    expect(countArgs.where).toEqual(findManyArgs.where);
    expect(findManyArgs.select).not.toHaveProperty('name_normalized');
    expect(findManyArgs.select).not.toHaveProperty('sekolah_id');
  });

  it('creates an active tenant-owned schedule with defaults and explicit false values', async () => {
    mockPrisma.jenisAbsensiUmum.findFirst.mockResolvedValue({
      is_active: true,
    });
    mockPrisma.jadwalAbsensiUmum.create.mockResolvedValue(
      rawItem({ tolerance_minutes: 0, is_active: false }),
    );

    const result = await service.create(10, {
      jenis_absensi_umum_id: 12,
      day_of_week: 1,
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
    expect(mockPrisma.jadwalAbsensiUmum.create).toHaveBeenCalledWith({
      data: {
        sekolah_id: 10,
        jenis_absensi_umum_id: 12,
        day_of_week: 1,
        name: 'Salat Subuh',
        name_normalized: 'salat subuh',
        start_time: '04:30',
        tolerance_minutes: 0,
        end_time: '05:15',
        is_active: false,
      },
      select: expect.any(Object),
    });
    expect(result).toMatchObject({ tolerance_minutes: 0, is_active: false });
  });

  it('defaults omitted tolerance and active status on create', async () => {
    mockPrisma.jenisAbsensiUmum.findFirst.mockResolvedValue({
      is_active: true,
    });
    mockPrisma.jadwalAbsensiUmum.create.mockResolvedValue(rawItem());

    await service.create(10, {
      jenis_absensi_umum_id: 12,
      day_of_week: 1,
      name: 'Salat Subuh',
      start_time: '04:30',
      end_time: '05:15',
    });

    expect(mockPrisma.jadwalAbsensiUmum.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          tolerance_minutes: 0,
          is_active: true,
        }),
      }),
    );
  });

  it('rejects an inactive master for create without writing', async () => {
    mockPrisma.jenisAbsensiUmum.findFirst.mockResolvedValue({
      is_active: false,
    });

    await expect(
      service.create(10, {
        jenis_absensi_umum_id: 12,
        day_of_week: 1,
        name: 'Salat Subuh',
        start_time: '04:30',
        end_time: '05:15',
      }),
    ).rejects.toThrow(BadRequestException);
    expect(mockPrisma.jadwalAbsensiUmum.create).not.toHaveBeenCalled();
  });

  it('does not reveal a master belonging to another tenant', async () => {
    mockPrisma.jenisAbsensiUmum.findFirst.mockResolvedValue(null);

    await expect(
      service.create(10, {
        jenis_absensi_umum_id: 99,
        day_of_week: 1,
        name: 'Salat Subuh',
        start_time: '04:30',
        end_time: '05:15',
      }),
    ).rejects.toThrow(NotFoundException);
    expect(mockPrisma.jadwalAbsensiUmum.create).not.toHaveBeenCalled();
  });

  it('retains an inactive original master while allowing other edits', async () => {
    mockPrisma.jadwalAbsensiUmum.findFirst.mockResolvedValue({
      jenis_absensi_umum_id: 12,
    });
    mockPrisma.jadwalAbsensiUmum.update.mockResolvedValue(
      rawItem({
        name: 'Salat Subuh Akhir',
        jenisAbsensiUmum: { id: 12, name: 'Salat', is_active: false },
        is_active: false,
      }),
    );

    const result = await service.update(10, 1, {
      jenis_absensi_umum_id: 12,
      day_of_week: 1,
      name: '  Salat Subuh   Akhir ',
      start_time: '04:30',
      tolerance_minutes: 10,
      end_time: '05:15',
      is_active: false,
    });

    expect(mockPrisma.jenisAbsensiUmum.findFirst).not.toHaveBeenCalled();
    expect(mockPrisma.jadwalAbsensiUmum.update).toHaveBeenCalledWith({
      where: { id: 1, sekolah_id: 10 },
      data: {
        jenis_absensi_umum_id: 12,
        day_of_week: 1,
        name: 'Salat Subuh Akhir',
        name_normalized: 'salat subuh akhir',
        start_time: '04:30',
        tolerance_minutes: 10,
        end_time: '05:15',
        is_active: false,
      },
      select: expect.any(Object),
    });
    expect(result.jenis_absensi_umum.is_active).toBe(false);
  });

  it('rejects changing to an inactive master', async () => {
    mockPrisma.jadwalAbsensiUmum.findFirst.mockResolvedValue({
      jenis_absensi_umum_id: 12,
    });
    mockPrisma.jenisAbsensiUmum.findFirst.mockResolvedValue({
      is_active: false,
    });

    await expect(
      service.update(10, 1, {
        jenis_absensi_umum_id: 13,
        day_of_week: 1,
        name: 'Salat Subuh',
        start_time: '04:30',
        tolerance_minutes: 0,
        end_time: '05:15',
        is_active: true,
      }),
    ).rejects.toThrow(BadRequestException);
    expect(mockPrisma.jadwalAbsensiUmum.update).not.toHaveBeenCalled();
  });

  it('maps a duplicate unique constraint to a friendly conflict', async () => {
    mockPrisma.jenisAbsensiUmum.findFirst.mockResolvedValue({
      is_active: true,
    });
    mockPrisma.jadwalAbsensiUmum.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('duplicate', {
        code: 'P2002',
        clientVersion: '6.19.2',
      }),
    );

    await expect(
      service.create(10, {
        jenis_absensi_umum_id: 12,
        day_of_week: 1,
        name: 'SALAT SUBUH',
        start_time: '04:30',
        end_time: '05:15',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('scopes detail and delete to the verified tenant', async () => {
    mockPrisma.jadwalAbsensiUmum.findFirst.mockResolvedValue(null);
    await expect(service.findOne(10, 99)).rejects.toThrow(NotFoundException);
    expect(mockPrisma.jadwalAbsensiUmum.findFirst).toHaveBeenCalledWith({
      where: { id: 99, sekolah_id: 10 },
      select: expect.any(Object),
    });

    mockPrisma.jadwalAbsensiUmum.deleteMany.mockResolvedValue({ count: 0 });
    await expect(service.remove(10, 99)).rejects.toThrow(NotFoundException);
    expect(mockPrisma.jadwalAbsensiUmum.deleteMany).toHaveBeenCalledWith({
      where: { id: 99, sekolah_id: 10 },
    });
  });
});
