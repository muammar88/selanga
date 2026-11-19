import { ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreatePresensiDto } from './dto/create-presensi.dto';
import { PresensiService } from './presensi.service';

describe('PresensiService', () => {
  let service: PresensiService;
  let prisma: PrismaService;

  const mockPrismaService = {
    $transaction: jest.fn(),
    sekolah: {
      findUnique: jest.fn(),
    },
    presensi: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    pegawai: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
    },
    workDay: {
      findMany: jest.fn(),
    },
    workTime: {
      findUnique: jest.fn(),
    },
    oneTimeHolliday: {
      findFirst: jest.fn(),
    },
    annualHolliday: {
      findFirst: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PresensiService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<PresensiService>(PresensiService);
    prisma = module.get<PrismaService>(PrismaService);
    mockPrismaService.$transaction.mockImplementation(
      async (callback: (tx: typeof mockPrismaService) => Promise<unknown>) =>
        callback(mockPrismaService),
    );
    mockPrismaService.sekolah.findUnique.mockResolvedValue({
      timezone: 'Asia/Jakarta',
    } as any);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return paginated presensi records', async () => {
      mockPrismaService.presensi.findMany.mockResolvedValue([]);
      mockPrismaService.presensi.count.mockResolvedValue(0);

      const result = await service.findAll(
        1,
        '2024-01-01',
        '2024-01-31',
        1,
        10,
      );
      expect(result.data.list).toBeDefined();
      expect(result.data.total).toEqual(0);
    });
  });

  describe('findOne', () => {
    it('should return a presensi record if found', async () => {
      const mockRecord = { id: 1, sekolah_id: 1 };
      mockPrismaService.presensi.findFirst.mockResolvedValue(mockRecord);

      const result = await service.findOne(1, 1);
      expect(result.id).toEqual(1);
    });

    it('should throw NotFoundException if not found', async () => {
      mockPrismaService.presensi.findFirst.mockResolvedValue(null);
      await expect(service.findOne(99, 1)).rejects.toThrow(NotFoundException);
    });
  });

  describe('findDataPegawai', () => {
    it('should return a list of pegawai formatted for dropdown', async () => {
      const mockPegawais = [{ id: 1, name: 'John Doe', nip: '123' }];
      mockPrismaService.pegawai.findMany.mockResolvedValue(mockPegawais);

      const result = await service.findDataPegawai(1);
      expect(result.data[0].id).toEqual(1);
      expect(result.data[0].name).toContain('John Doe');
    });
  });

  describe('create', () => {
    const dto: CreatePresensiDto = {
      pegawai_id: 7,
      date_presensi: '2026-11-23',
      check_in_time: '08:20',
      check_out_time: '16:00',
    };

    beforeEach(() => {
      mockPrismaService.pegawai.findFirst.mockResolvedValue({ id: 7 } as any);
      mockPrismaService.workDay.findMany.mockResolvedValue([
        { id: 99, name: 'Senin' },
      ] as any);
      mockPrismaService.workTime.findUnique.mockResolvedValue({
        scheduled_start_time: '08:00',
        late_tolerance_minutes: 15,
      } as any);
      mockPrismaService.oneTimeHolliday.findFirst.mockResolvedValue(null);
      mockPrismaService.annualHolliday.findFirst.mockResolvedValue(null);
      mockPrismaService.presensi.create.mockResolvedValue({ id: 1 } as any);
    });

    it('stores LATE with one atomic configuration snapshot', async () => {
      const result = await service.create(1, dto);

      expect(result).toEqual({ error: null, message: 'Success' });
      expect(mockPrismaService.presensi.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          sekolah_id: 1,
          pegawai_id: 7,
          presensi_date: new Date('2026-11-23T00:00:00.000Z'),
          attendance_evaluation: 'LATE',
          evaluation_reason: null,
          scheduled_start_time_snapshot: '08:00',
          late_tolerance_minutes_snapshot: 15,
          evaluation_timezone_snapshot: 'Asia/Jakarta',
        }),
      });
      expect(mockPrismaService.$transaction).toHaveBeenCalledWith(
        expect.any(Function),
        {
          isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
        },
      );
    });

    it('stores NOT_EVALUATED on a holiday without losing attendance', async () => {
      mockPrismaService.oneTimeHolliday.findFirst.mockResolvedValue({
        id: 1,
      } as any);

      await service.create(1, dto);

      expect(mockPrismaService.presensi.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          attendance_evaluation: 'NOT_EVALUATED',
          evaluation_reason: 'Hari libur sekolah',
        }),
      });
    });

    it('uses the employee identity supplied by the session-safe path', async () => {
      await service.createForPegawai(1, 7, {
        date_presensi: dto.date_presensi,
        check_in_time: '08:10',
        check_out_time: dto.check_out_time,
      });

      expect(mockPrismaService.pegawai.findFirst).toHaveBeenCalledWith({
        where: { id: 7, sekolah_id: 1 },
        select: { id: true },
      });
      expect(mockPrismaService.presensi.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          pegawai_id: 7,
          attendance_evaluation: 'ON_TIME',
        }),
      });
    });

    it('rejects an employee from another school before creating attendance', async () => {
      mockPrismaService.pegawai.findFirst.mockResolvedValue(null);

      await expect(service.create(1, dto)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(mockPrismaService.presensi.create).not.toHaveBeenCalled();
    });

    it('maps the unique employee/date conflict to a business conflict', async () => {
      mockPrismaService.$transaction.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('duplicate', {
          code: 'P2002',
          clientVersion: '6.19.2',
        }),
      );

      await expect(service.create(1, dto)).rejects.toBeInstanceOf(
        ConflictException,
      );
    });

    it('rejects invalid time values before opening a transaction', async () => {
      await expect(
        service.create(1, { ...dto, check_in_time: '25:99' }),
      ).rejects.toMatchObject({
        status: 400,
      });
      expect(mockPrismaService.$transaction).not.toHaveBeenCalled();
    });

    it('rejects an impossible calendar date before opening a transaction', async () => {
      await expect(
        service.create(1, { ...dto, date_presensi: '2026-02-30' }),
      ).rejects.toMatchObject({
        status: 400,
      });
      expect(mockPrismaService.$transaction).not.toHaveBeenCalled();
    });

    it('should create a presensi record successfully', async () => {
      const dto: CreatePresensiDto = {
        pegawai_id: 1,
        date_presensi: '2026-11-23',
        check_in_time: '08:00',
        check_out_time: '17:00',
      };

      const result = await service.create(1, dto);
      expect(result).toEqual({ error: null, message: 'Success' });
      expect(mockPrismaService.presensi.create).toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should remove a presensi record', async () => {
      mockPrismaService.presensi.delete.mockResolvedValue({ id: 1 });
      await service.remove(1);
      expect(mockPrismaService.presensi.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });
  });
});
