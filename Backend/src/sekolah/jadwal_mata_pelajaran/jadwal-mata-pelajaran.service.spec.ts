import {
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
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
    kelas: {
      _count: {
        siswa: 20,
      },
    },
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
      expect(mockPrismaService.subjectSchedule.create).toHaveBeenCalled();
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
