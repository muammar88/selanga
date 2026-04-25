import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { $Enums } from '@prisma/client';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateSiswaDto } from './dto/create.dto';
import { UpdateSiswaDto } from './dto/update.dto';
import { SiswaEntity } from './entities/siswa.entity';
import { SiswaService } from './siswa.service';

jest.mock('fs', () => ({
  existsSync: jest.fn(),
  mkdirSync: jest.fn(),
  promises: {
    unlink: jest.fn().mockResolvedValue(undefined),
  },
}));
jest.mock('sharp');
jest.mock('path');

describe('SiswaService', () => {
  let service: SiswaService;
  let prisma: PrismaService;

  const mockPrismaService = {
    siswa: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    sppSiswa: {
      findFirst: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SiswaService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = await module.resolve<SiswaService>(SiswaService);
    prisma = await module.resolve<PrismaService>(PrismaService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return a list of siswa and total count', async () => {
      const mockSiswas = [
        {
          id: 1,
          name: 'John Doe',
          nis: '12345',
          gender: 'laki_laki',
          level: 1,
          status: 'aktif',
          updated_at: new Date(),
          kelas: { name: '1A' },
          parent: { name: 'Jane Parent' },
        },
      ];
      mockPrismaService.siswa.findMany.mockResolvedValue(mockSiswas);
      mockPrismaService.siswa.count.mockResolvedValue(1);

      const result = await service.findAll(1, 'John', 1, 10);

      expect(result.data.list.length).toEqual(1);
      expect(result.data.total).toEqual(1);
      expect(prisma.siswa.findMany).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return a siswa if found', async () => {
      const mockSiswa = { id: 1, name: 'John Doe' };
      mockPrismaService.siswa.findFirst.mockResolvedValue(mockSiswa);

      const result = await service.findOne(1, 1);
      expect(result.name).toEqual('John Doe');
      expect(prisma.siswa.findFirst).toHaveBeenCalled();
    });

    it('should throw NotFoundException if siswa not found', async () => {
      mockPrismaService.siswa.findFirst.mockResolvedValue(null);

      await expect(service.findOne(99, 1)).rejects.toThrow(NotFoundException);
    });
  });

  describe('create', () => {
    const createDto: CreateSiswaDto = {
      name: 'John Doe',
      parent_id: 1,
      gender: $Enums.Gender.laki_laki,
      level: 1,
      status_siswa: $Enums.StatusSiswa.aktif,
      tahun_ajaran_id: 1,
    };

    it('should create a new siswa without photo', async () => {
      mockPrismaService.siswa.create.mockResolvedValue({ id: 1, ...createDto });

      const result = await service.create(1, createDto);

      expect(result).toBeDefined();
      expect(prisma.siswa.create).toHaveBeenCalled();
    });

    it('should create a new siswa with photo', async () => {
      const mockFile = { buffer: Buffer.from('test') } as Express.Multer.File;
      (path.join as jest.Mock).mockReturnValue('mock/path/photo.webp');
      (fs.existsSync as jest.Mock).mockReturnValue(false);
      (sharp as unknown as jest.Mock).mockReturnValue({
        resize: jest.fn().mockReturnThis(),
        webp: jest.fn().mockReturnThis(),
        toFile: jest.fn().mockResolvedValue({}),
      });

      mockPrismaService.siswa.create.mockResolvedValue({
        id: 1,
        ...createDto,
        photo: 'mock/url',
      });

      const result = await service.create(1, createDto, mockFile);

      expect(result).toBeDefined();
      expect(sharp).toHaveBeenCalled();
      expect(prisma.siswa.create).toHaveBeenCalled();
    });
  });

  describe('update', () => {
    const mockSiswa = { id: 1, name: 'Old Name', sekolah_id: 1 } as SiswaEntity;
    const updateDto: UpdateSiswaDto = { name: 'New Name' };

    it('should update siswa successfully', async () => {
      mockPrismaService.siswa.update.mockResolvedValue({
        ...mockSiswa,
        name: 'New Name',
      });

      const result = await service.update(1, mockSiswa, updateDto);

      expect(result.name).toEqual('New Name');
      expect(prisma.siswa.update).toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should remove a siswa and its photo', async () => {
      const mockSiswa = {
        id: 1,
        photo: '/public/photo.webp',
        sekolah_id: 1,
      } as SiswaEntity;
      (path.basename as jest.Mock).mockReturnValue('photo.webp');
      (fs.existsSync as jest.Mock).mockReturnValue(true);
      (mockPrismaService.sppSiswa.findFirst as jest.Mock).mockResolvedValue(
        null,
      );

      await service.remove(1, mockSiswa);

      expect(fs.promises.unlink).toHaveBeenCalled();
      expect(prisma.siswa.delete).toHaveBeenCalled();
    });

    it('should throw error if siswa has spp', async () => {
      const mockSiswa = {
        id: 1,
        photo: '/public/photo.webp',
        sekolah_id: 1,
      } as SiswaEntity;
      (path.basename as jest.Mock).mockReturnValue('photo.webp');
      (fs.existsSync as jest.Mock).mockReturnValue(true);
      (mockPrismaService.sppSiswa.findFirst as jest.Mock).mockResolvedValue({
        id: 1,
      });

      await expect(service.remove(1, mockSiswa)).rejects.toThrow(
        'Siswa tidak dapat dihapus karena memiliki riwayat pembayaran SPP. Silakan ubah status siswa menjadi \"Keluar\" atau \"Lulus\" sebagai gantinya',
      );
    });
  });

  describe('promote', () => {
    it('should update level and kelas_id', async () => {
      const body = { level: 2, kelas_id: 3 };
      mockPrismaService.siswa.update.mockResolvedValue({ id: 1, ...body });

      const result = await service.promote(1, 1, body);

      expect(result.level).toEqual(2);
      expect(prisma.siswa.update).toHaveBeenCalled();
    });
  });
});
