import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateTahunAjaranDto } from './dto/create.dto';
import { UpdateTahunAjaranDto } from './dto/update.dto';
import { TahunAjaranEntity } from './entities/tahun-ajaran.entity';
import { TahunAjaranService } from './tahun-ajaran.service';

const DATE_RANGE_MESSAGE =
  'Tanggal selesai tahun ajaran tidak boleh lebih awal dari tanggal mulai.';
const VALID_DTO: CreateTahunAjaranDto = {
  name: '2026/2027',
  start_date: '2026-07-01',
  end_date: '2027-06-30',
};

const prismaError = (
  code: string,
  message: string,
  meta?: Record<string, unknown>,
) =>
  new Prisma.PrismaClientKnownRequestError(message, {
    code,
    clientVersion: '6.19.2',
    meta,
  });

describe('TahunAjaranService', () => {
  let service: TahunAjaranService;

  const mockPrismaService = {
    tahunAjaran: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    siswa: {
      count: jest.fn(),
    },
    ppdb: {
      count: jest.fn(),
    },
    subjectSchedule: {
      count: jest.fn(),
    },
    sekolah: {
      findUnique: jest.fn(),
    },
    $queryRaw: jest.fn(),
    $transaction: jest.fn(),
    presensiSiswa: {
      count: jest.fn(),
      findMany: jest.fn(),
    },
  };

  const storedRecord = (
    overrides: Partial<TahunAjaranEntity> = {},
  ): TahunAjaranEntity =>
    ({
      id: 1,
      sekolah_id: 1,
      name: '2026/2027',
      start_date: '2026-07-01',
      end_date: '2027-06-30',
      created_at: new Date(),
      updated_at: new Date(),
      ...overrides,
    }) as TahunAjaranEntity;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TahunAjaranService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<TahunAjaranService>(TahunAjaranService);
    jest.clearAllMocks();
    mockPrismaService.$queryRaw.mockReset();
    mockPrismaService.$transaction.mockReset();
    mockPrismaService.presensiSiswa.count.mockReset();
    mockPrismaService.presensiSiswa.findMany.mockReset();
    mockPrismaService.$queryRaw
      .mockResolvedValueOnce([{ id: 1 }])
      .mockResolvedValueOnce([]);
    mockPrismaService.$transaction.mockImplementation(
      (callback: (client: typeof mockPrismaService) => unknown) =>
        callback(mockPrismaService),
    );
    mockPrismaService.presensiSiswa.count.mockResolvedValue(0);
    mockPrismaService.presensiSiswa.findMany.mockResolvedValue([]);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('creates a valid date-only range using UTC dates for validation and storage', async () => {
      const mockResult = {
        id: 1,
        sekolah_id: 1,
        ...VALID_DTO,
        start_date: new Date('2026-07-01T00:00:00.000Z'),
        end_date: new Date('2027-06-30T00:00:00.000Z'),
        created_at: new Date(),
        updated_at: new Date(),
      };
      mockPrismaService.tahunAjaran.create.mockResolvedValue(mockResult);

      const result = await service.create(1, VALID_DTO);

      expect(result.start_date).toBe('2026-07-01');
      expect(result.end_date).toBe('2027-06-30');
      expect(mockPrismaService.tahunAjaran.create).toHaveBeenCalledWith({
        data: {
          sekolah_id: 1,
          name: VALID_DTO.name,
          start_date: new Date('2026-07-01T00:00:00.000Z'),
          end_date: new Date('2027-06-30T00:00:00.000Z'),
        },
      });
    });

    it('rejects a reversed range before writing', async () => {
      await expect(
        service.create(1, {
          ...VALID_DTO,
          start_date: '2026-07-01',
          end_date: '2026-06-30',
        }),
      ).rejects.toMatchObject({
        status: 400,
        response: { message: DATE_RANGE_MESSAGE },
      });

      expect(mockPrismaService.tahunAjaran.create).not.toHaveBeenCalled();
    });

    it('accepts two equal dates', async () => {
      const dto = {
        ...VALID_DTO,
        start_date: '2026-07-01',
        end_date: '2026-07-01',
      };
      mockPrismaService.tahunAjaran.create.mockResolvedValue({
        id: 1,
        sekolah_id: 1,
        ...dto,
        start_date: new Date('2026-07-01T00:00:00.000Z'),
        end_date: new Date('2026-07-01T00:00:00.000Z'),
        created_at: new Date(),
        updated_at: new Date(),
      });

      await expect(service.create(1, dto)).resolves.toMatchObject({
        start_date: '2026-07-01',
        end_date: '2026-07-01',
      });
    });

    it.each([
      ['empty start date', { start_date: '' }],
      ['null end date', { end_date: null }],
      ['impossible calendar date', { start_date: '2026-02-30' }],
      ['malformed date', { end_date: 'not-a-date' }],
    ])('rejects %s without writing', async (_label, override) => {
      await expect(
        service.create(1, {
          ...VALID_DTO,
          ...override,
        } as CreateTahunAjaranDto),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(mockPrismaService.tahunAjaran.create).not.toHaveBeenCalled();
    });

    it('normalizes ISO timestamps with offsets to the UTC calendar day', async () => {
      const dto = {
        ...VALID_DTO,
        start_date: '2026-07-01T23:30:00+07:00',
        end_date: '2026-07-02T06:30:00+09:00',
      };
      mockPrismaService.tahunAjaran.create.mockResolvedValue({
        id: 1,
        sekolah_id: 1,
        ...dto,
        start_date: new Date('2026-07-01T00:00:00.000Z'),
        end_date: new Date('2026-07-01T00:00:00.000Z'),
        created_at: new Date(),
        updated_at: new Date(),
      });

      await service.create(1, dto);

      expect(mockPrismaService.tahunAjaran.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          start_date: new Date('2026-07-01T00:00:00.000Z'),
          end_date: new Date('2026-07-01T00:00:00.000Z'),
        }),
      });
    });

    it('preserves support for ISO timestamps with a lowercase UTC marker', async () => {
      const dto = {
        ...VALID_DTO,
        start_date: '2026-07-01T12:00:00z',
        end_date: '2027-06-30T12:00:00z',
      };
      mockPrismaService.tahunAjaran.create.mockResolvedValue({
        id: 1,
        sekolah_id: 1,
        ...dto,
        start_date: new Date('2026-07-01T00:00:00.000Z'),
        end_date: new Date('2027-06-30T00:00:00.000Z'),
        created_at: new Date(),
        updated_at: new Date(),
      });

      await expect(service.create(1, dto)).resolves.toMatchObject({
        start_date: '2026-07-01',
        end_date: '2027-06-30',
      });
      expect(mockPrismaService.tahunAjaran.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          start_date: new Date('2026-07-01T00:00:00.000Z'),
          end_date: new Date('2027-06-30T00:00:00.000Z'),
        }),
      });
    });

    it.each([['2026-07-01T23:30'], ['2026-07-01 23:30'], ['20260701']])(
      'treats timezone-less or basic-form ISO input %s as UTC without using process timezone',
      async (startDate) => {
        const dto = {
          ...VALID_DTO,
          start_date: startDate,
          end_date: '2027-06-30',
        };
        mockPrismaService.tahunAjaran.create.mockResolvedValue({
          id: 1,
          sekolah_id: 1,
          ...dto,
          start_date: new Date('2026-07-01T00:00:00.000Z'),
          end_date: new Date('2027-06-30T00:00:00.000Z'),
          created_at: new Date(),
          updated_at: new Date(),
        });

        await service.create(1, dto);

        expect(mockPrismaService.tahunAjaran.create).toHaveBeenCalledWith({
          data: expect.objectContaining({
            start_date: new Date('2026-07-01T00:00:00.000Z'),
          }),
        });
      },
    );

    it('maps only the year-range database constraint to a business error', async () => {
      mockPrismaService.tahunAjaran.create.mockRejectedValue(
        prismaError('P2004', 'constraint failed', {
          database_error:
            'new row for relation "TahunAjaran" violates check constraint "TahunAjaran_date_range_check"',
        }),
      );

      await expect(service.create(1, VALID_DTO)).rejects.toMatchObject({
        status: 400,
        response: { message: DATE_RANGE_MESSAGE },
      });
    });

    it('maps the actual Prisma 6 PostgreSQL check error for this constraint', async () => {
      mockPrismaService.tahunAjaran.create.mockRejectedValue(
        new Prisma.PrismaClientUnknownRequestError(
          [
            'Error occurred during query execution:',
            'ConnectorError(ConnectorError { user_facing_error: None, kind: QueryError(PostgresError { code: "23514", message: "new row for relation "TahunAjaran" violates check constraint "TahunAjaran_date_range_check"',
          ].join('\n'),
          { clientVersion: '6.19.2' },
        ),
      );

      await expect(service.create(1, VALID_DTO)).rejects.toMatchObject({
        status: 400,
        response: { message: DATE_RANGE_MESSAGE },
      });
    });

    it.each([
      [
        'another check constraint',
        prismaError('P2004', 'constraint failed', {
          database_error: 'violates check constraint "other_constraint"',
        }),
      ],
      ['another database error', prismaError('P2002', 'duplicate')],
      [
        'an unrelated unknown database error',
        new Prisma.PrismaClientUnknownRequestError(
          'PostgresError { code: "23505" }',
          { clientVersion: '6.19.2' },
        ),
      ],
      ['a generic error', new Error('database unavailable')],
    ])('keeps %s as a server error', async (_label, error) => {
      mockPrismaService.tahunAjaran.create.mockRejectedValue(error);

      await expect(service.create(1, VALID_DTO)).rejects.toBeInstanceOf(
        InternalServerErrorException,
      );
    });
  });

  describe('findAllOption', () => {
    it('returns mapped options', async () => {
      mockPrismaService.sekolah.findUnique.mockResolvedValue({
        id: 1,
        timezone: 'Asia/Jakarta',
      });
      const mockData = [
        {
          id: 1,
          name: '2023/2024',
          start_date: new Date('2023-07-01T00:00:00.000Z'),
          end_date: new Date('2024-06-30T00:00:00.000Z'),
        },
      ];
      mockPrismaService.tahunAjaran.findMany.mockResolvedValue(mockData);

      const result = await service.findAllOption('uuid-123');

      expect(result.data.list[0]).toMatchObject({
        id: 1,
        start_date: '2023-07-01',
        end_date: '2024-06-30',
      });
      expect(mockPrismaService.tahunAjaran.findMany).toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('returns paginated list', async () => {
      const mockData = [
        {
          id: 1,
          name: '2023/2024',
          start_date: new Date('2023-07-01T00:00:00.000Z'),
          end_date: new Date('2024-06-30T00:00:00.000Z'),
        },
      ];
      mockPrismaService.tahunAjaran.findMany.mockResolvedValue(mockData);
      mockPrismaService.tahunAjaran.count.mockResolvedValue(1);

      const result = await service.findAll(1, '2023', 1, 10);

      expect(result.data.total).toBe(1);
      expect(result.data.list[0]).toMatchObject({
        start_date: '2023-07-01',
        end_date: '2024-06-30',
      });
      expect(mockPrismaService.tahunAjaran.count).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('returns the stored calendar dates', async () => {
      mockPrismaService.tahunAjaran.findFirst.mockResolvedValue({
        ...storedRecord(),
        start_date: new Date('2023-07-01T00:00:00.000Z'),
        end_date: new Date('2024-06-30T00:00:00.000Z'),
      });

      const result = await service.findOne(1, 1);

      expect(result).toMatchObject({
        id: 1,
        start_date: '2023-07-01',
        end_date: '2024-06-30',
      });
    });

    it('throws NotFoundException if not found', async () => {
      mockPrismaService.tahunAjaran.findFirst.mockResolvedValue(null);
      await expect(service.findOne(1, 1)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('updates two dates and name when the resulting range is valid', async () => {
      const dto: UpdateTahunAjaranDto = {
        name: '2027/2028',
        start_date: '2027-07-01',
        end_date: '2028-06-30',
      };
      const updated = {
        ...storedRecord(),
        ...dto,
        start_date: new Date('2027-07-01T00:00:00.000Z'),
        end_date: new Date('2028-06-30T00:00:00.000Z'),
      };
      mockPrismaService.tahunAjaran.update.mockResolvedValue(updated);

      await expect(service.update(storedRecord(), dto)).resolves.toMatchObject({
        name: '2027/2028',
        start_date: '2027-07-01',
        end_date: '2028-06-30',
      });
      expect(mockPrismaService.tahunAjaran.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: {
          name: '2027/2028',
          start_date: new Date('2027-07-01T00:00:00.000Z'),
          end_date: new Date('2028-06-30T00:00:00.000Z'),
        },
      });
    });

    it('rejects a reversed final range before changing name or dates', async () => {
      await expect(
        service.update(storedRecord(), {
          name: 'Should not persist',
          start_date: '2027-07-01',
          end_date: '2027-06-30',
        }),
      ).rejects.toMatchObject({
        status: 400,
        response: { message: DATE_RANGE_MESSAGE },
      });

      expect(mockPrismaService.tahunAjaran.update).not.toHaveBeenCalled();
    });

    it('validates a start-date-only update against the stored end date', async () => {
      await expect(
        service.update(storedRecord(), { start_date: '2027-07-01' }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(mockPrismaService.tahunAjaran.update).not.toHaveBeenCalled();
    });

    it('validates an end-date-only update against the stored start date', async () => {
      await expect(
        service.update(storedRecord(), { end_date: '2026-06-30' }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(mockPrismaService.tahunAjaran.update).not.toHaveBeenCalled();
    });

    it('sends only a valid changed start date', async () => {
      mockPrismaService.tahunAjaran.update.mockResolvedValue({
        ...storedRecord(),
        start_date: new Date('2026-08-01T00:00:00.000Z'),
      });

      await service.update(storedRecord(), { start_date: '2026-08-01' });

      expect(mockPrismaService.tahunAjaran.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { start_date: new Date('2026-08-01T00:00:00.000Z') },
      });
    });

    it('sends only a valid changed end date', async () => {
      mockPrismaService.tahunAjaran.update.mockResolvedValue({
        ...storedRecord(),
        end_date: new Date('2027-07-31T00:00:00.000Z'),
      });

      await service.update(storedRecord(), { end_date: '2027-07-31' });

      expect(mockPrismaService.tahunAjaran.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { end_date: new Date('2027-07-31T00:00:00.000Z') },
      });
    });

    it('accepts an update that makes both dates equal', async () => {
      mockPrismaService.tahunAjaran.update.mockResolvedValue({
        ...storedRecord(),
        start_date: new Date('2027-01-01T00:00:00.000Z'),
        end_date: new Date('2027-01-01T00:00:00.000Z'),
      });

      await service.update(storedRecord(), {
        start_date: '2027-01-01',
        end_date: '2027-01-01',
      });
    });

    it('updates only the name for a valid stored range without touching dates', async () => {
      mockPrismaService.tahunAjaran.update.mockResolvedValue({
        ...storedRecord(),
        name: 'New Name',
      });

      await service.update(storedRecord(), { name: 'New Name' });

      expect(mockPrismaService.tahunAjaran.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { name: 'New Name' },
      });
    });

    it('rejects a name-only update when the stored legacy range is reversed', async () => {
      await expect(
        service.update(
          storedRecord({
            start_date: '2027-01-01',
            end_date: '2026-12-31',
          }),
          { name: 'New Name' },
        ),
      ).rejects.toMatchObject({
        status: 400,
        response: { message: DATE_RANGE_MESSAGE },
      });

      expect(mockPrismaService.tahunAjaran.update).not.toHaveBeenCalled();
    });

    it.each([
      ['null start date', { start_date: null }],
      ['empty end date', { end_date: '' }],
      ['invalid start date', { start_date: '2026-02-30' }],
    ])('rejects %s without writing', async (_label, override) => {
      await expect(
        service.update(storedRecord(), override as UpdateTahunAjaranDto),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(mockPrismaService.tahunAjaran.update).not.toHaveBeenCalled();
    });

    it('allows a legacy reversed range to be corrected in one request', async () => {
      const legacy = storedRecord({
        start_date: '2027-01-01',
        end_date: '2026-12-31',
      });
      mockPrismaService.tahunAjaran.update.mockResolvedValue({
        ...legacy,
        start_date: new Date('2026-07-01T00:00:00.000Z'),
        end_date: new Date('2027-06-30T00:00:00.000Z'),
      });

      await expect(
        service.update(legacy, {
          start_date: '2026-07-01',
          end_date: '2027-06-30',
        }),
      ).resolves.toMatchObject({
        start_date: '2026-07-01',
        end_date: '2027-06-30',
      });
    });

    it('maps the date-range constraint error during an update', async () => {
      mockPrismaService.tahunAjaran.update.mockRejectedValue(
        prismaError('P2004', 'constraint failed', {
          database_error:
            'violates check constraint "TahunAjaran_date_range_check"',
        }),
      );

      await expect(
        service.update(storedRecord(), { name: 'New Name' }),
      ).rejects.toMatchObject({
        status: 400,
        response: { message: DATE_RANGE_MESSAGE },
      });
    });

    it('rejects a narrowed range when linked attendance falls outside it', async () => {
      mockPrismaService.presensiSiswa.count.mockResolvedValue(2);
      mockPrismaService.presensiSiswa.findMany.mockResolvedValue([
        { presensi_date: new Date('2027-06-01T00:00:00.000Z') },
      ]);

      await expect(
        service.update(storedRecord(), { end_date: '2027-05-31' }),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(mockPrismaService.$transaction).toHaveBeenCalled();
      expect(mockPrismaService.$queryRaw).toHaveBeenCalledTimes(2);
      expect(mockPrismaService.tahunAjaran.update).not.toHaveBeenCalled();
    });

    it('locks the year and schedules before changing a valid range', async () => {
      mockPrismaService.tahunAjaran.update.mockResolvedValue({
        ...storedRecord(),
        end_date: new Date('2027-05-31T00:00:00.000Z'),
      });

      await service.update(storedRecord(), { end_date: '2027-05-31' });

      expect(mockPrismaService.$queryRaw).toHaveBeenNthCalledWith(
        1,
        expect.anything(),
      );
      expect(mockPrismaService.$queryRaw).toHaveBeenNthCalledWith(
        2,
        expect.anything(),
      );
      expect(mockPrismaService.presensiSiswa.count).toHaveBeenCalledWith({
        where: expect.objectContaining({
          subjectSchedule: { tahun_ajaran_id: 1 },
        }),
      });
    });
  });

  describe('remove', () => {
    it('throws BadRequestException if siswa exists', async () => {
      mockPrismaService.subjectSchedule.count.mockResolvedValue(0);
      mockPrismaService.siswa.count.mockResolvedValue(1);
      await expect(
        service.remove({ id: 1 } as TahunAjaranEntity),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws BadRequestException if ppdb exists', async () => {
      mockPrismaService.subjectSchedule.count.mockResolvedValue(0);
      mockPrismaService.siswa.count.mockResolvedValue(0);
      mockPrismaService.ppdb.count.mockResolvedValue(1);
      await expect(
        service.remove({ id: 1 } as TahunAjaranEntity),
      ).rejects.toThrow(BadRequestException);
    });

    it('deletes entity if no relations exist', async () => {
      mockPrismaService.subjectSchedule.count.mockResolvedValue(0);
      mockPrismaService.siswa.count.mockResolvedValue(0);
      mockPrismaService.ppdb.count.mockResolvedValue(0);
      mockPrismaService.tahunAjaran.delete.mockResolvedValue({});

      const result = await service.remove({ id: 1 } as TahunAjaranEntity);
      expect(result.message).toBeDefined();
      expect(mockPrismaService.tahunAjaran.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it('keeps a year that is still used by schedules', async () => {
      mockPrismaService.subjectSchedule.count.mockResolvedValue(2);

      await expect(
        service.remove({ id: 1 } as TahunAjaranEntity),
      ).rejects.toThrow(
        'Tahun ajaran tidak dapat dihapus karena masih digunakan oleh jadwal mata pelajaran.',
      );
      expect(mockPrismaService.tahunAjaran.delete).not.toHaveBeenCalled();
    });
  });
});
