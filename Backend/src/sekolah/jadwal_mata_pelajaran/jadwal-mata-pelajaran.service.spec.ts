import {
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { instanceToPlain } from 'class-transformer';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateJadwalMataPelajaranDto } from './dto/create-jadwal-mata-pelajaran.dto';
import { UpdateJadwalMataPelajaranDto } from './dto/update-jadwal-mata-pelajaran.dto';
import { DayEnum } from './entities/subject-schedule-findAll.entity';
import { JadwalMataPelajaranService } from './jadwal-mata-pelajaran.service';

describe('JadwalMataPelajaranService', () => {
  let service: JadwalMataPelajaranService;
  let prisma: PrismaService;

  const mockPrismaService = {
    subjectSchedule: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    sekolah: {
      findUnique: jest.fn(),
    },
  };

  const mockSubjectSchedule = {
    id: 1,
    sekolah_id: 1,
    subject_id: 1,
    pegawai_id: 1,
    kelas_id: 1,
    room_id: 1,
    day: DayEnum.SENIN,
    start_time: '08:00',
    end_time: '10:00',
    updated_at: new Date(),
    subject: {
      name: 'Matematika',
    },
    pegawai: {
      name: 'Guru Uji',
      password: 'dummy-employee-password',
      refresh_token: 'dummy-employee-refresh-token',
    },
    kelas: {
      name: 'X-A',
      _count: {
        siswa: 20,
      },
    },
    room: {
      name: 'Ruang Uji',
    },
    sekolah: {
      id: 1,
      name: 'Sekolah Uji',
      access_token: 'dummy-access-token',
      refresh_token: 'dummy-refresh-token',
      telegram_bot_token: 'dummy-telegram-token',
      telegram_chat_id: 'dummy-telegram-chat',
      jwt_secret_sekolah: 'dummy-jwt-secret',
      jwt_secret_expires_sekolah: '1d',
      jwt_refresh_secret_sekolah: 'dummy-jwt-refresh-secret',
      jwt_refresh_secret_expires_sekolah: '7d',
    },
  };

  const expectNoSecrets = (value: unknown) => {
    const serialized = JSON.stringify(instanceToPlain(value));
    expect(serialized).not.toContain('dummy-access-token');
    expect(serialized).not.toContain('dummy-refresh-token');
    expect(serialized).not.toContain('dummy-telegram-token');
    expect(serialized).not.toContain('dummy-telegram-chat');
    expect(serialized).not.toContain('dummy-jwt-secret');
    expect(serialized).not.toContain('dummy-jwt-refresh-secret');
    expect(serialized).not.toContain('dummy-employee-password');
    expect(serialized).not.toContain('dummy-employee-refresh-token');
  };

  const expectSafeProjection = (include: Record<string, any>) => {
    expect(include).not.toHaveProperty('sekolah');
    expect(include.subject).toEqual({ select: { name: true } });
    expect(include.pegawai).toEqual({
      select: { name: true, photo: true },
    });
    expect(include.room).toEqual({ select: { name: true } });
    expect(include.kelas).toEqual({
      select: {
        name: true,
        _count: {
          select: {
            siswa: true,
          },
        },
      },
    });
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JadwalMataPelajaranService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<JadwalMataPelajaranService>(
      JadwalMataPelajaranService,
    );
    prisma = module.get<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const dto: CreateJadwalMataPelajaranDto = {
      subject_id: 1,
      pegawai_id: 1,
      kelas_id: 1,
      room_id: 1,
      day: DayEnum.SENIN,
      start_time: '08:00',
      end_time: '10:00',
    };

    it('should create a subject schedule successfully', async () => {
      mockPrismaService.subjectSchedule.create.mockResolvedValue(
        mockSubjectSchedule,
      );

      const result = await service.create(1, dto);

      expect(result.message).toBe('Jadwal mata pelajaran berhasil ditambahkan');
      expect(result.data).toBeDefined();
      expectNoSecrets(result.data);
      expect(mockPrismaService.subjectSchedule.create).toHaveBeenCalled();
      expectSafeProjection(
        mockPrismaService.subjectSchedule.create.mock.calls[0][0].include,
      );
    });

    it('should throw InternalServerErrorException on error', async () => {
      mockPrismaService.subjectSchedule.create.mockRejectedValue(new Error());
      await expect(service.create(1, dto)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('findAll', () => {
    it('should return a list of subject schedules', async () => {
      mockPrismaService.subjectSchedule.findMany.mockResolvedValue([
        mockSubjectSchedule,
      ]);
      mockPrismaService.subjectSchedule.count.mockResolvedValue(1);

      const result = await service.findAll(1);

      expect(result.message).toBe('Success');
      expect(result.data.list).toHaveLength(1);
      expect(result.data.total).toBe(1);
      expectNoSecrets(result.data.list);
      expectSafeProjection(
        mockPrismaService.subjectSchedule.findMany.mock.calls[0][0].include,
      );
    });
  });

  describe('findOne', () => {
    it('should return a subject schedule if found', async () => {
      mockPrismaService.subjectSchedule.findFirst.mockResolvedValue(
        mockSubjectSchedule,
      );

      const result = await service.findOne(1, 1);

      expect(result.message).toBe('Success');
      expect(result.data.id).toBe(1);
      expectNoSecrets(result.data);
      expectSafeProjection(
        mockPrismaService.subjectSchedule.findFirst.mock.calls[0][0].include,
      );
    });

    it('should throw NotFoundException if not found', async () => {
      mockPrismaService.subjectSchedule.findFirst.mockResolvedValue(null);
      await expect(service.findOne(1, 1)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    const dto: UpdateJadwalMataPelajaranDto = { day: DayEnum.SELASA };

    it('should update a subject schedule successfully', async () => {
      mockPrismaService.subjectSchedule.findFirst.mockResolvedValue(
        mockSubjectSchedule,
      );
      mockPrismaService.subjectSchedule.update.mockResolvedValue({
        ...mockSubjectSchedule,
        day: DayEnum.SELASA,
      });

      const result = await service.update(1, 1, dto);

      expect(result.message).toBe('Jadwal mata pelajaran berhasil diperbarui');
      expect(result.data.day).toBe(DayEnum.SELASA);
      expectNoSecrets(result.data);
      expectSafeProjection(
        mockPrismaService.subjectSchedule.update.mock.calls[0][0].include,
      );
    });
  });

  describe('remove', () => {
    it('should remove a subject schedule successfully', async () => {
      mockPrismaService.subjectSchedule.findFirst.mockResolvedValue(
        mockSubjectSchedule,
      );
      mockPrismaService.subjectSchedule.delete.mockResolvedValue(
        mockSubjectSchedule,
      );

      const result = await service.remove(1, 1);

      expect(result.message).toBe('Jadwal mata pelajaran berhasil dihapus');
      expect(mockPrismaService.subjectSchedule.delete).toHaveBeenCalled();
    });
  });
});
