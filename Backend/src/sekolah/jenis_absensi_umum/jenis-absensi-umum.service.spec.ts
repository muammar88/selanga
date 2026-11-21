import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateJenisAbsensiUmumDto } from './dto/create-jenis-absensi-umum.dto';
import { FindJenisAbsensiUmumQueryDto } from './dto/find-jenis-absensi-umum-query.dto';
import { UpdateJenisAbsensiUmumDto } from './dto/update-jenis-absensi-umum.dto';
import {
  normalizeJenisAbsensiUmumDescription,
  normalizeJenisAbsensiUmumName,
  normalizeJenisAbsensiUmumSearch,
} from './jenis-absensi-umum.normalization';
import { JenisAbsensiUmumService } from './jenis-absensi-umum.service';

const rawItem = (overrides: Record<string, unknown> = {}) => ({
  id: 1,
  name: 'Upacara Senin',
  description: 'Kegiatan mingguan',
  is_active: true,
  created_at: new Date('2026-11-21T01:00:00.000Z'),
  updated_at: new Date('2026-11-21T02:00:00.000Z'),
  ...overrides,
});

describe('JenisAbsensiUmum normalization', () => {
  it('collapses whitespace while preserving display capitalization', () => {
    expect(normalizeJenisAbsensiUmumName('  Upacara   Senin ')).toBe(
      'Upacara Senin',
    );
    expect(normalizeJenisAbsensiUmumSearch('  UPACARA   SENIN ')).toBe(
      'upacara senin',
    );
  });

  it('turns empty descriptions into null and trims non-empty descriptions', () => {
    expect(normalizeJenisAbsensiUmumDescription('   ')).toBeNull();
    expect(normalizeJenisAbsensiUmumDescription('  Kegiatan  pagi  ')).toBe(
      'Kegiatan  pagi',
    );
  });
});

describe('JenisAbsensiUmumService', () => {
  let service: JenisAbsensiUmumService;

  const mockPrisma = {
    jenisAbsensiUmum: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      count: jest.fn(),
      updateMany: jest.fn(),
      update: jest.fn(),
      deleteMany: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JenisAbsensiUmumService,
        {
          provide: PrismaService,
          useValue: mockPrisma,
        },
      ],
    }).compile();

    service = module.get(JenisAbsensiUmumService);
    jest.clearAllMocks();
  });

  it('scopes, normalizes, orders, and paginates the tenant list', async () => {
    mockPrisma.jenisAbsensiUmum.findMany.mockResolvedValue([rawItem()]);
    mockPrisma.jenisAbsensiUmum.count.mockResolvedValue(11);
    const query = Object.assign(new FindJenisAbsensiUmumQueryDto(), {
      search: '  UPACARA   SENIN ',
      page: 2,
      limit: 5,
    });

    const result = await service.findAll(10, query);
    const findManyArgs = mockPrisma.jenisAbsensiUmum.findMany.mock.calls[0][0];
    const countArgs = mockPrisma.jenisAbsensiUmum.count.mock.calls[0][0];

    expect(result.data.total).toBe(11);
    expect(result.data.list[0]).toMatchObject({
      id: 1,
      name: 'Upacara Senin',
      is_active: true,
    });
    expect(findManyArgs).toMatchObject({
      where: {
        sekolah_id: 10,
        name_normalized: { contains: 'upacara senin' },
      },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
      skip: 5,
      take: 5,
    });
    expect(countArgs.where).toEqual(findManyArgs.where);
    expect(findManyArgs.select).not.toHaveProperty('name_normalized');
    expect(findManyArgs.select).not.toHaveProperty('sekolah_id');
  });

  it('filters active choices without changing an explicit false value', async () => {
    mockPrisma.jenisAbsensiUmum.findMany.mockResolvedValue([]);
    mockPrisma.jenisAbsensiUmum.count.mockResolvedValue(0);
    const query = Object.assign(new FindJenisAbsensiUmumQueryDto(), {
      is_active: false,
      page: 1,
      limit: 100,
    });

    await service.findAll(10, query);

    expect(mockPrisma.jenisAbsensiUmum.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { sekolah_id: 10, is_active: false },
      }),
    );
    expect(mockPrisma.jenisAbsensiUmum.count).toHaveBeenCalledWith({
      where: { sekolah_id: 10, is_active: false },
    });
  });

  it('creates with a normalized name, null description, and active default', async () => {
    mockPrisma.jenisAbsensiUmum.create.mockResolvedValue(rawItem());
    const dto: CreateJenisAbsensiUmumDto = {
      name: '  Upacara   Senin ',
      description: '   ',
    };

    await service.create(10, dto);

    expect(mockPrisma.jenisAbsensiUmum.create).toHaveBeenCalledWith({
      data: {
        sekolah_id: 10,
        name: 'Upacara Senin',
        name_normalized: 'upacara senin',
        description: null,
        is_active: true,
      },
      select: expect.objectContaining({
        id: true,
        name: true,
        description: true,
        is_active: true,
      }),
    });
  });

  it('persists an explicit false status without a truthy fallback', async () => {
    mockPrisma.jenisAbsensiUmum.create.mockResolvedValue(
      rawItem({ is_active: false }),
    );

    const result = await service.create(10, {
      name: 'Salat Duha',
      is_active: false,
    });

    expect(mockPrisma.jenisAbsensiUmum.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ is_active: false }),
      }),
    );
    expect(result.is_active).toBe(false);
  });

  it('maps a database unique violation to a clear tenant conflict', async () => {
    mockPrisma.jenisAbsensiUmum.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('duplicate', {
        code: 'P2002',
        clientVersion: '6.19.2',
      }),
    );

    await expect(service.create(10, { name: 'UPACARA SENIN' })).rejects.toThrow(
      new ConflictException(
        'Nama jenis absensi umum sudah digunakan di sekolah ini.',
      ),
    );
  });

  it('returns 404 when a record is outside the verified tenant', async () => {
    mockPrisma.jenisAbsensiUmum.findFirst.mockResolvedValue(null);

    await expect(service.findOne(10, 99)).rejects.toThrow(NotFoundException);
    expect(mockPrisma.jenisAbsensiUmum.findFirst).toHaveBeenCalledWith({
      where: { id: 99, sekolah_id: 10 },
      select: expect.any(Object),
    });
  });

  it('updates name, nullable description, and false status within tenant scope', async () => {
    mockPrisma.jenisAbsensiUmum.update.mockResolvedValue(
      rawItem({ description: null, is_active: false }),
    );
    const dto: UpdateJenisAbsensiUmumDto = {
      name: '  Apel   Pagi ',
      description: null,
      is_active: false,
    };

    const result = await service.update(10, 1, dto);

    expect(mockPrisma.jenisAbsensiUmum.update).toHaveBeenCalledWith({
      where: { id: 1, sekolah_id: 10 },
      data: {
        name: 'Apel Pagi',
        name_normalized: 'apel pagi',
        description: null,
        is_active: false,
      },
      select: expect.objectContaining({
        id: true,
        name: true,
        description: true,
        is_active: true,
        created_at: true,
        updated_at: true,
      }),
    });
    expect(mockPrisma.jenisAbsensiUmum.updateMany).not.toHaveBeenCalled();
    expect(mockPrisma.jenisAbsensiUmum.findFirst).not.toHaveBeenCalled();
    expect(result.is_active).toBe(false);
  });

  it('does not update a record that belongs to another tenant', async () => {
    mockPrisma.jenisAbsensiUmum.update.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('not found', {
        code: 'P2025',
        clientVersion: '6.19.2',
      }),
    );

    await expect(
      service.update(10, 99, {
        name: 'Upacara Senin',
        description: null,
        is_active: true,
      }),
    ).rejects.toThrow(NotFoundException);

    expect(mockPrisma.jenisAbsensiUmum.update).toHaveBeenCalledWith({
      where: { id: 99, sekolah_id: 10 },
      data: expect.any(Object),
      select: expect.any(Object),
    });
    expect(mockPrisma.jenisAbsensiUmum.updateMany).not.toHaveBeenCalled();
  });

  it('deletes with tenant scope', async () => {
    mockPrisma.jenisAbsensiUmum.deleteMany.mockResolvedValue({ count: 1 });

    await service.remove(10, 1);

    expect(mockPrisma.jenisAbsensiUmum.deleteMany).toHaveBeenCalledWith({
      where: { id: 1, sekolah_id: 10 },
    });
  });

  it('returns 404 for delete outside tenant scope', async () => {
    mockPrisma.jenisAbsensiUmum.deleteMany.mockResolvedValue({ count: 0 });

    await expect(service.remove(10, 99)).rejects.toThrow(NotFoundException);
  });

  it('maps a future schedule foreign-key restriction to a friendly conflict', async () => {
    mockPrisma.jenisAbsensiUmum.deleteMany.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('restricted', {
        code: 'P2003',
        clientVersion: '6.19.2',
      }),
    );

    await expect(service.remove(10, 1)).rejects.toThrow(
      /sudah digunakan oleh jadwal/,
    );
  });
});
