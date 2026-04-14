import {
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { HariLiburTahunanService } from './hari-libur-tahunan.service';

const mockPrismaService = {
  annualHolliday: {
    findMany: jest.fn(),
    count: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
};

describe('HariLiburTahunanService', () => {
  let service: HariLiburTahunanService;
  let prisma: typeof mockPrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HariLiburTahunanService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<HariLiburTahunanService>(HariLiburTahunanService);
    prisma = module.get(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findOne', () => {
    it('should return a record if it exists', async () => {
      const rec = { id: 1, sekolah_id: 1, day: 1, month: 1, desc: 'Test' };
      prisma.annualHolliday.findFirst.mockResolvedValue(rec);

      const result = await service.findOne(1, 1);
      expect(result.id).toEqual(1);
    });

    it('should throw NotFoundException if not found', async () => {
      prisma.annualHolliday.findFirst.mockResolvedValue(null);
      await expect(service.findOne(999, 1)).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('should successfully create a record', async () => {
      const createDto = { day: 1, month: 1, desc: 'Tahun Baru' };
      const rec = {
        id: 1,
        sekolah_id: 1,
        day: createDto.day,
        month: createDto.month,
        desc: createDto.desc,
      };
      prisma.annualHolliday.create.mockResolvedValue(rec);

      const result = await service.create(1, createDto);
      expect(result.desc).toEqual('Tahun Baru');
      expect(prisma.annualHolliday.create).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException on create fail', async () => {
      const createDto = { day: 1, month: 1, desc: 'Tahun Baru' };
      prisma.annualHolliday.create.mockRejectedValue(new Error('DB Error'));

      await expect(service.create(1, createDto)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });
});
