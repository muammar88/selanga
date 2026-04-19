import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreatePresensiDto } from './dto/create-presensi.dto';
import { PresensiService } from './presensi.service';

describe('PresensiService', () => {
  let service: PresensiService;
  let prisma: PrismaService;

  const mockPrismaService = {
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
    it('should create a presensi record successfully', async () => {
      const dto: CreatePresensiDto = {
        pegawai_id: 1,
        date_presensi: '2024-01-01',
        check_in_time: '08:00',
        check_out_time: '17:00',
      };
      mockPrismaService.presensi.create.mockResolvedValue({ id: 1 });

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
