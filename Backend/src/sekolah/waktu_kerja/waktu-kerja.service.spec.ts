import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { instanceToPlain } from 'class-transformer';
import { PrismaService } from 'src/prisma/prisma.service';
import { validateWorkTimeWindow } from '../common/time/work-time-window';
import { CreateWaktuKerjaDto } from './dto/create-waktu-kerja.dto';
import { UpdateWaktuKerjaDto } from './dto/update-waktu-kerja.dto';
import { WaktuKerjaEntity } from './entities/waktu-kerja.entity';
import { WaktuKerjaService } from './waktu-kerja.service';

describe('WaktuKerjaService', () => {
  let service: WaktuKerjaService;
  let prisma: PrismaService;

  const mockPrismaService = {
    $queryRaw: jest.fn(),
    $transaction: jest.fn(),
    workTime: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    workDay: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
    },
  };
  mockPrismaService.$transaction.mockImplementation(
    async (callback: (tx: typeof mockPrismaService) => Promise<unknown>) =>
      callback(mockPrismaService),
  );

  beforeEach(async () => {
    mockPrismaService.$transaction.mockImplementation(
      async (callback: (tx: typeof mockPrismaService) => Promise<unknown>) =>
        callback(mockPrismaService),
    );
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        WaktuKerjaService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<WaktuKerjaService>(WaktuKerjaService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return a list of waktu-kerja and total count', async () => {
      const mockWorkDays = [{ id: 1, name: 'Senin' }];
      const mockWorkTimes = [
        {
          id: 1,
          work_day_id: 1,
          start_check_in: '08:00',
          end_check_in: '13:30',
          start_check_out: '13:31',
          end_check_out: '23:30',
          scheduled_start_time: '08:00',
          late_tolerance_minutes: 15,
          workDay: { name: 'Senin' },
        },
      ];
      mockPrismaService.workDay.findMany.mockResolvedValue(mockWorkDays);
      mockPrismaService.workTime.findMany.mockResolvedValue(mockWorkTimes);

      const result = await service.findAll(1);

      expect(result.data.list.length).toEqual(1);
      expect(result.data.total).toEqual(1);
      expect(result.data.list[0]).toMatchObject({
        is_complete: true,
        schedule_valid: true,
        schedule_invalid_reason_code: null,
      });
      expect(prisma.workDay.findMany).toHaveBeenCalled();
      expect(prisma.workTime.findMany).toHaveBeenCalled();
    });

    it('marks a stored overlapping schedule invalid without mutating it', async () => {
      mockPrismaService.workDay.findMany.mockResolvedValue([
        { id: 1, name: 'Minggu' },
      ]);
      mockPrismaService.workTime.findMany.mockResolvedValue([
        {
          id: 1,
          work_day_id: 1,
          start_check_in: '08:00',
          end_check_in: '13:30',
          start_check_out: '10:30',
          end_check_out: '23:30',
          scheduled_start_time: '08:00',
          late_tolerance_minutes: 15,
          workDay: { name: 'Minggu' },
        },
      ]);

      const result = await service.findAll(1);

      expect(result.data.list[0]).toMatchObject({
        is_complete: false,
        schedule_valid: false,
        schedule_invalid_reason_code: 'work_time_overlap',
      });
      expect(result.data.list[0].schedule_invalid_reason).toContain(
        'bertumpang tindih',
      );
      expect(mockPrismaService.workTime.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { sekolah_id: 1 } }),
      );
      expect(mockPrismaService.workTime.create).not.toHaveBeenCalled();
      expect(mockPrismaService.workTime.update).not.toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException on error', async () => {
      mockPrismaService.workDay.findMany.mockRejectedValue(new Error());
      await expect(service.findAll(1)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('findOne', () => {
    it('should return a waktu-kerja if found', async () => {
      const mockWaktuKerja = { id: 1, work_day_id: 1 };
      mockPrismaService.workTime.findFirst.mockResolvedValue(mockWaktuKerja);

      const result = await service.findOne(1, 1);
      expect(result.id).toEqual(1);
      expect(prisma.workTime.findFirst).toHaveBeenCalledWith({
        where: { id: 1, sekolah_id: 1 },
        include: { workDay: true },
      });
    });

    it('should throw NotFoundException if waktu kerja not found', async () => {
      mockPrismaService.workTime.findFirst.mockResolvedValue(null);

      await expect(service.findOne(99, 1)).rejects.toThrow(NotFoundException);
    });

    it('keeps school identity internally while excluding it from response serialization', async () => {
      mockPrismaService.workTime.findFirst.mockResolvedValue({
        id: 1,
        sekolah_id: 10,
        work_day_id: 1,
        start_check_in: '08:00',
        end_check_in: '13:30',
        start_check_out: '13:31',
        end_check_out: '23:30',
        scheduled_start_time: '08:00',
        late_tolerance_minutes: 15,
        created_at: new Date('2026-01-01T00:00:00.000Z'),
        updated_at: new Date('2026-01-02T00:00:00.000Z'),
        workDay: { id: 1, name: 'Senin' },
      });

      const result = await service.findOne(1, 10);

      expect(result.sekolah_id).toBe(10);
      expect(instanceToPlain(result)).not.toHaveProperty('sekolah_id');
    });
  });

  describe('create', () => {
    const createDto: CreateWaktuKerjaDto = {
      work_day_id: 1,
      start_check_in: '08:00',
      end_check_in: '13:30',
      start_check_out: '13:31',
      end_check_out: '23:30',
      scheduled_start_time: '08:00',
      late_tolerance_minutes: 15,
    };

    it('should create a new waktu-kerja if valid', async () => {
      mockPrismaService.workDay.findUnique.mockResolvedValue({ id: 1 });
      mockPrismaService.workTime.findFirst.mockResolvedValue(null);
      mockPrismaService.workTime.create.mockResolvedValue({
        id: 2,
        sekolah_id: 1,
        ...createDto,
      });

      const result = await service.create(1, createDto);

      expect(result).toBeDefined();
      expect(result.is_complete).toBe(true);
      expect(prisma.workTime.create).toHaveBeenCalled();
    });

    it.each([
      [
        'overlap',
        { start_check_out: '10:30', end_check_out: '23:30' },
        'work_time_overlap',
      ],
      [
        'equal boundary',
        { start_check_out: '13:30', end_check_out: '23:30' },
        'work_time_overlap',
      ],
      [
        'reversed check-in',
        { start_check_in: '23:00', end_check_in: '01:00' },
        'work_time_invalid',
      ],
      [
        'reversed check-out',
        { start_check_out: '23:30', end_check_out: '13:31' },
        'work_time_invalid',
      ],
    ])(
      'rejects %s before inserting a schedule',
      async (_label, patch, reasonCode) => {
        mockPrismaService.workDay.findUnique.mockResolvedValue({ id: 1 });
        mockPrismaService.workTime.findFirst.mockResolvedValue(null);

        await expect(
          service.create(1, { ...createDto, ...patch }),
        ).rejects.toMatchObject({
          status: 400,
          response: expect.objectContaining({
            reason_code: reasonCode,
          }),
        });
        expect(mockPrismaService.workTime.create).not.toHaveBeenCalled();
      },
    );

    it('should throw NotFoundException if workDay not found', async () => {
      mockPrismaService.workDay.findUnique.mockResolvedValue(null);

      await expect(service.create(1, createDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ConflictException if duplicate work_day_id', async () => {
      mockPrismaService.workDay.findUnique.mockResolvedValue({ id: 1 });
      mockPrismaService.workTime.findFirst.mockResolvedValue({ id: 3 });

      await expect(service.create(1, createDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('update', () => {
    const mockWaktuKerja = {
      id: 1,
      sekolah_id: 10,
      work_day_id: 1,
      start_check_in: '08:00',
      end_check_in: '13:30',
      start_check_out: '13:31',
      end_check_out: '23:30',
      scheduled_start_time: '08:00',
      late_tolerance_minutes: 15,
    } as WaktuKerjaEntity;
    const updateDto: UpdateWaktuKerjaDto = {
      start_check_in: '06:00',
    };

    beforeEach(() => {
      mockPrismaService.$queryRaw.mockResolvedValue([
        {
          ...mockWaktuKerja,
        },
      ]);
    });

    it('should update waktu-kerja successfully', async () => {
      mockPrismaService.workTime.update.mockResolvedValue({
        ...mockWaktuKerja,
        start_check_in: '06:00',
      });

      const result = await service.update(mockWaktuKerja, updateDto);

      expect(result.start_check_in).toEqual('06:00');
      expect(prisma.workTime.update).toHaveBeenCalled();
      expect(mockPrismaService.$queryRaw.mock.calls[0][0].join('')).toContain(
        'FOR UPDATE',
      );
    });

    it('validates a partial update against the stored schedule and does not write on overlap', async () => {
      await expect(
        service.update(mockWaktuKerja, { start_check_out: '12:00' }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(mockPrismaService.workTime.update).not.toHaveBeenCalled();
    });

    it('allows a partial update to repair a legacy overlapping schedule', async () => {
      const legacy = {
        ...mockWaktuKerja,
        start_check_out: '10:30',
      } as WaktuKerjaEntity;
      mockPrismaService.$queryRaw.mockResolvedValue([
        {
          ...legacy,
        },
      ]);
      mockPrismaService.workTime.update.mockResolvedValue({
        ...legacy,
        start_check_out: '14:00',
      });

      const result = await service.update(legacy, {
        start_check_out: '14:00',
      });

      expect(result.start_check_out).toBe('14:00');
      expect(result.is_complete).toBe(true);
      expect(prisma.workTime.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { start_check_out: '14:00' },
      });
    });

    it('updates an entity produced by the real findOne transformation flow', async () => {
      const legacyDatabaseRow = {
        id: 1,
        sekolah_id: 10,
        work_day_id: 1,
        start_check_in: '08:00',
        end_check_in: '13:30',
        start_check_out: '10:30',
        end_check_out: '23:30',
        scheduled_start_time: '08:00',
        late_tolerance_minutes: 15,
        created_at: new Date('2026-01-01T00:00:00.000Z'),
        updated_at: new Date('2026-01-02T00:00:00.000Z'),
        workDay: { id: 1, name: 'Minggu' },
      };
      const repairedRow = {
        ...legacyDatabaseRow,
        start_check_out: '14:00',
      };
      mockPrismaService.workTime.findFirst.mockResolvedValue(legacyDatabaseRow);
      mockPrismaService.$queryRaw.mockResolvedValue([{ ...legacyDatabaseRow }]);
      mockPrismaService.workTime.update.mockResolvedValue(repairedRow);

      const found = await service.findOne(1, 10);
      const updated = await service.update(found, {
        start_check_out: '14:00',
      });

      expect(found).toBeInstanceOf(WaktuKerjaEntity);
      expect(found.sekolah_id).toBe(10);
      expect(updated).toMatchObject({
        id: 1,
        start_check_out: '14:00',
        is_complete: true,
      });
      expect(mockPrismaService.$queryRaw).toHaveBeenCalled();
      expect(mockPrismaService.workTime.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { start_check_out: '14:00' },
      });
    });

    it('should throw NotFoundException if new workDay is not found', async () => {
      mockPrismaService.workDay.findUnique.mockResolvedValue(null);

      await expect(
        service.update(mockWaktuKerja, { work_day_id: 2, ...updateDto }),
      ).rejects.toThrow(NotFoundException);
    });

    it('serializes concurrent updates under a row lock and never stores overlap', async () => {
      const initial = {
        id: 1,
        sekolah_id: 10,
        work_day_id: 1,
        start_check_in: '08:00',
        end_check_in: '09:00',
        start_check_out: '10:30',
        end_check_out: '17:00',
        scheduled_start_time: '08:00',
        late_tolerance_minutes: 15,
      };
      const stored = { ...initial };
      let transactionQueue = Promise.resolve();

      mockPrismaService.$transaction.mockImplementation(
        (callback: (tx: any) => Promise<unknown>) => {
          const operation = transactionQueue.then(() =>
            callback({
              $queryRaw: jest.fn(async () => [{ ...stored }]),
              workDay: {
                findUnique: jest.fn(async () => ({ id: 1 })),
              },
              workTime: {
                update: jest.fn(async ({ data }: { data: any }) => {
                  Object.assign(stored, data);
                  return { ...stored };
                }),
              },
            }),
          );
          transactionQueue = operation.then(
            () => undefined,
            () => undefined,
          );
          return operation;
        },
      );

      const results = await Promise.allSettled([
        service.update(initial as unknown as WaktuKerjaEntity, {
          end_check_in: '10:00',
        }),
        service.update(initial as unknown as WaktuKerjaEntity, {
          start_check_out: '09:30',
        }),
      ]);

      expect(
        results.filter((result) => result.status === 'fulfilled'),
      ).toHaveLength(1);
      expect(
        results.filter((result) => result.status === 'rejected'),
      ).toHaveLength(1);
      const rejected = results.find((result) => result.status === 'rejected');
      expect(rejected?.status).toBe('rejected');
      if (rejected?.status === 'rejected') {
        expect(rejected.reason).toBeInstanceOf(BadRequestException);
        expect(
          (rejected.reason as BadRequestException).getResponse(),
        ).toMatchObject({ reason_code: 'work_time_overlap' });
      }
      expect(validateWorkTimeWindow(stored).valid).toBe(true);
      expect([
        ['10:00', '10:30'],
        ['09:00', '09:30'],
      ]).toContainEqual([stored.end_check_in, stored.start_check_out]);
      expect(mockPrismaService.workTime.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should remove a waktu-kerja', async () => {
      const mockWaktuKerja = { id: 1 } as WaktuKerjaEntity;
      mockPrismaService.workTime.delete.mockResolvedValue(mockWaktuKerja);

      await service.remove(mockWaktuKerja);
      expect(prisma.workTime.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });

    it('should throw Error if delete fails', async () => {
      const mockWaktuKerja = { id: 1 } as WaktuKerjaEntity;
      mockPrismaService.workTime.delete.mockRejectedValue(new Error());

      await expect(service.remove(mockWaktuKerja)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });
});
