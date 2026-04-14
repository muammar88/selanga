import {
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { HariLiburService } from './hari-libur.service';

const mockPrismaService = {
  oneTimeHolliday: {
    findMany: jest.fn(),
    count: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
};

describe('HariLiburService', () => {
  let service: HariLiburService;
  let prisma: typeof mockPrismaService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HariLiburService,
        { provide: PrismaService, useValue: mockPrismaService },
      ],
    }).compile();

    service = module.get<HariLiburService>(HariLiburService);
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
      const rec = { id: 1, sekolah_id: 1, holiday: new Date(), desc: 'Test' };
      prisma.oneTimeHolliday.findFirst.mockResolvedValue(rec);

      const result = await service.findOne(1, 1);
      expect(result.id).toEqual(1);
    });

    it('should throw NotFoundException if not found', async () => {
      prisma.oneTimeHolliday.findFirst.mockResolvedValue(null);
      await expect(service.findOne(999, 1)).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    it('should successfully create a record', async () => {
      const createDto = { holiday: '2024-01-01', desc: 'Tahun Baru' };
      const rec = {
        id: 1,
        sekolah_id: 1,
        holiday: new Date(createDto.holiday),
        desc: createDto.desc,
      };
      prisma.oneTimeHolliday.create.mockResolvedValue(rec);

      const result = await service.create(1, createDto);
      expect(result.desc).toEqual('Tahun Baru');
      expect(prisma.oneTimeHolliday.create).toHaveBeenCalled();
    });

    it('should throw InternalServerErrorException on create fail', async () => {
      const createDto = { holiday: '2024-01-01', desc: 'Tahun Baru' };
      prisma.oneTimeHolliday.create.mockRejectedValue(new Error('DB Error'));

      await expect(service.create(1, createDto)).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });
});
