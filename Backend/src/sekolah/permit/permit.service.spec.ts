import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { $Enums, Prisma } from '@prisma/client';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreatePermitDto } from './dto/create-permit.dto';
import { PermitService } from './permit.service';

const utcDate = (value: string) => new Date(`${value}T00:00:00.000Z`);

describe('PermitService', () => {
  let service: PermitService;

  const transactionClient = {
    $queryRaw: jest.fn(),
    permit: {
      findFirst: jest.fn(),
      create: jest.fn(),
    },
  };

  const mockPrismaService = {
    $transaction: jest.fn(),
    permit: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    pegawai: {
      findMany: jest.fn(),
    },
  };

  const createDto = (
    overrides: Partial<CreatePermitDto> = {},
  ): CreatePermitDto => ({
    pegawai_id: 9,
    type: $Enums.PermitType.izin,
    start_permit_date: utcDate('2026-11-13'),
    end_permit_date: utcDate('2026-11-14'),
    ...overrides,
  });

  beforeEach(async () => {
    mockPrismaService.$transaction.mockImplementation(
      async (callback: (tx: typeof transactionClient) => Promise<unknown>) =>
        callback(transactionClient),
    );
    transactionClient.$queryRaw.mockResolvedValue([{ id: 9 }]);
    transactionClient.permit.findFirst.mockResolvedValue(null);
    transactionClient.permit.create.mockResolvedValue({ id: 1 });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PermitService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<PermitService>(PermitService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return paginated permits', async () => {
      mockPrismaService.permit.findMany.mockResolvedValue([]);
      mockPrismaService.permit.count.mockResolvedValue(0);

      const result = await service.findAll(1, '', 1, 10);

      expect(result.data.list).toBeDefined();
      expect(result.data.total).toEqual(0);
    });
  });

  describe('findOne', () => {
    it('should return a permit if found', async () => {
      mockPrismaService.permit.findFirst.mockResolvedValue({
        id: 1,
        sekolah_id: 1,
      });

      const result = await service.findOne(1, 1);

      expect(result.id).toEqual(1);
    });

    it('should throw NotFoundException if not found', async () => {
      mockPrismaService.permit.findFirst.mockResolvedValue(null);

      await expect(service.findOne(99, 1)).rejects.toThrow(NotFoundException);
    });
  });

  describe('findDataPegawaiPermit', () => {
    it('returns every employee in the tenant without filtering by today', async () => {
      mockPrismaService.pegawai.findMany.mockResolvedValue([
        { id: 9, name: 'Pegawai A', nip: '001' },
      ]);

      const result = await service.findDataPegawaiPermit(17);

      expect(mockPrismaService.pegawai.findMany).toHaveBeenCalledWith({
        where: { sekolah_id: 17 },
        orderBy: { created_at: 'desc' },
      });
      expect(result.data).toEqual([
        { id: 9, name: 'Pegawai A (NIP: 001)', photo: null },
      ]);
    });
  });

  describe('create', () => {
    it('locks the tenant employee and creates through the same transaction', async () => {
      const result = await service.create(17, createDto());

      const [lockQuery] = transactionClient.$queryRaw.mock.calls[0] as [
        Prisma.Sql,
      ];
      expect(lockQuery.sql).toContain('FROM "Pegawai"');
      expect(lockQuery.sql).toContain('FOR UPDATE');
      expect(lockQuery.values).toEqual([9, 17]);
      expect(transactionClient.permit.findFirst).toHaveBeenCalledWith({
        where: {
          sekolah_id: 17,
          pegawai_id: 9,
          start_permit_date: { lte: utcDate('2026-11-14') },
          end_permit_date: { gte: utcDate('2026-11-13') },
        },
      });
      expect(transactionClient.permit.create).toHaveBeenCalledWith({
        data: {
          sekolah_id: 17,
          pegawai_id: 9,
          start_permit_date: utcDate('2026-11-13'),
          end_permit_date: utcDate('2026-11-14'),
          type: $Enums.PermitType.izin,
        },
      });
      expect(mockPrismaService.$transaction).toHaveBeenCalledWith(
        expect.any(Function),
        {
          isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
        },
      );
      expect(result).toEqual({ error: null, message: 'Success' });
    });

    it('normalizes accepted datetime components before both lookup and insert', async () => {
      await service.create(
        17,
        createDto({
          start_permit_date: new Date('2026-11-13T23:45:00.000Z'),
          end_permit_date: new Date('2026-11-14T00:15:00.000Z'),
        }),
      );

      expect(transactionClient.permit.findFirst).toHaveBeenCalledWith({
        where: expect.objectContaining({
          start_permit_date: { lte: utcDate('2026-11-14') },
          end_permit_date: { gte: utcDate('2026-11-13') },
        }),
      });
      expect(transactionClient.permit.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          start_permit_date: utcDate('2026-11-13'),
          end_permit_date: utcDate('2026-11-14'),
        }),
      });
    });

    it('accepts one UTC calendar day when the start time is later than the end time', async () => {
      const result = await service.create(
        17,
        createDto({
          start_permit_date: new Date('2026-11-13T18:00:00.000Z'),
          end_permit_date: new Date('2026-11-13T08:00:00.000Z'),
        }),
      );

      expect(result).toEqual({ error: null, message: 'Success' });
      expect(transactionClient.permit.findFirst).toHaveBeenCalledWith({
        where: expect.objectContaining({
          start_permit_date: { lte: utcDate('2026-11-13') },
          end_permit_date: { gte: utcDate('2026-11-13') },
        }),
      });
      expect(transactionClient.permit.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          start_permit_date: utcDate('2026-11-13'),
          end_permit_date: utcDate('2026-11-13'),
        }),
      });
    });

    it.each([
      ['identical period', '2026-11-10', '2026-11-12'],
      ['overlap on the right', '2026-11-11', '2026-11-13'],
      ['overlap on the left', '2026-11-09', '2026-11-11'],
      ['contained period', '2026-11-11', '2026-11-11'],
      ['covering period', '2026-11-09', '2026-11-14'],
      ['shared final date', '2026-11-12', '2026-11-13'],
      ['shared initial date', '2026-11-09', '2026-11-10'],
    ])('rejects an existing overlap: %s', async (_label, start, end) => {
      transactionClient.permit.findFirst.mockResolvedValue({ id: 10 });

      await expect(
        service.create(
          17,
          createDto({
            start_permit_date: utcDate(start),
            end_permit_date: utcDate(end),
            type: $Enums.PermitType.sakit,
          }),
        ),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(transactionClient.permit.create).not.toHaveBeenCalled();
    });

    it.each([
      ['before the existing period', '2026-11-08', '2026-11-09'],
      ['after the existing period', '2026-11-13', '2026-11-14'],
      ['one free day', '2026-11-15', '2026-11-15'],
    ])('allows a non-overlapping period %s', async (_label, start, end) => {
      const result = await service.create(
        17,
        createDto({
          start_permit_date: utcDate(start),
          end_permit_date: utcDate(end),
        }),
      );

      expect(result).toEqual({ error: null, message: 'Success' });
      expect(transactionClient.permit.create).toHaveBeenCalledTimes(1);
    });

    it('checks overlap by employee and school, not by permit type', async () => {
      await service.create(
        17,
        createDto({
          pegawai_id: 22,
          type: $Enums.PermitType.cuti_hamil,
        }),
      );

      const findFirstCall = transactionClient.permit.findFirst.mock
        .calls[0] as [{ where: Record<string, unknown> }];
      expect(findFirstCall[0].where).toMatchObject({
        sekolah_id: 17,
        pegawai_id: 22,
      });
      expect(findFirstCall[0].where).not.toHaveProperty('type');
    });

    it('rejects an employee outside the authenticated school with a generic 404', async () => {
      transactionClient.$queryRaw.mockResolvedValue([]);

      await expect(service.create(17, createDto())).rejects.toMatchObject({
        response: { message: 'Pegawai tidak ditemukan' },
        status: 404,
      });

      expect(transactionClient.permit.findFirst).not.toHaveBeenCalled();
      expect(transactionClient.permit.create).not.toHaveBeenCalled();
    });

    it('rejects a missing or invalid date when called without the HTTP DTO', async () => {
      await expect(
        service.create(
          17,
          createDto({ start_permit_date: undefined as unknown as Date }),
        ),
      ).rejects.toBeInstanceOf(BadRequestException);

      await expect(
        service.create(
          17,
          createDto({
            end_permit_date: new Date('invalid-date'),
          }),
        ),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(mockPrismaService.$transaction).not.toHaveBeenCalled();
    });

    it('rejects a reversed period before opening a transaction', async () => {
      await expect(
        service.create(
          17,
          createDto({
            start_permit_date: utcDate('2026-11-14'),
            end_permit_date: utcDate('2026-11-13'),
          }),
        ),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(mockPrismaService.$transaction).not.toHaveBeenCalled();
    });

    it('maps an unexpected database error to a generic server error', async () => {
      transactionClient.$queryRaw.mockRejectedValue(
        new Error('connection reset with tenant detail'),
      );

      await expect(service.create(17, createDto())).rejects.toEqual(
        new InternalServerErrorException('Gagal menyimpan permit'),
      );
    });
  });

  describe('remove', () => {
    it('should remove a permit', async () => {
      mockPrismaService.permit.delete.mockResolvedValue({ id: 1 });

      await service.remove(1);

      expect(mockPrismaService.permit.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });
  });
});
