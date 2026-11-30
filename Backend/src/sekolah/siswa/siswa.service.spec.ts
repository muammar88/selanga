import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { $Enums } from '@prisma/client';
import * as fs from 'fs';
import path from 'path';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateSiswaDto } from './dto/create.dto';
import { UpdateSiswaDto } from './dto/update.dto';
import { SiswaEntity } from './entities/siswa.entity';
import { SiswaService } from './siswa.service';

jest.mock('fs', () => ({
  existsSync: jest.fn(),
  mkdirSync: jest.fn(),
  writeFileSync: jest.fn(),
  promises: {
    writeFile: jest.fn().mockResolvedValue(undefined),
    unlink: jest.fn().mockResolvedValue(undefined),
  },
}));

describe('SiswaService', () => {
  let service: SiswaService;
  let prisma: PrismaService;

  const mockPrismaService = {
    siswa: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    kelas: {
      findFirst: jest.fn(),
    },
    parent: {
      findFirst: jest.fn(),
    },
    tahunAjaran: {
      findFirst: jest.fn(),
    },
    sppSiswa: {
      findFirst: jest.fn(),
    },
    presensiSiswa: {
      findFirst: jest.fn(),
    },
    presensiSiswaUmum: {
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

    it('applies the same class filter to the list and total', async () => {
      mockPrismaService.kelas.findFirst.mockResolvedValue({ id: 4 });
      mockPrismaService.siswa.findMany.mockResolvedValue([]);
      mockPrismaService.siswa.count.mockResolvedValue(0);

      await service.findAll(1, '', 2, 25, 4);

      const expectedWhere = {
        sekolah_id: 1,
        kelas_id: 4,
      };
      expect(mockPrismaService.siswa.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: expectedWhere, take: 25, skip: 25 }),
      );
      expect(mockPrismaService.siswa.count).toHaveBeenCalledWith({
        where: expectedWhere,
      });
    });

    it('supports students without a class', async () => {
      mockPrismaService.siswa.findMany.mockResolvedValue([]);
      mockPrismaService.siswa.count.mockResolvedValue(0);

      await service.findAll(1, undefined, 1, 10, null);

      expect(mockPrismaService.siswa.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { sekolah_id: 1, kelas_id: null },
        }),
      );
    });

    it('rejects a class from another tenant', async () => {
      mockPrismaService.kelas.findFirst.mockResolvedValue(null);

      await expect(service.findAll(1, '', 1, 10, 9)).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(mockPrismaService.siswa.findMany).not.toHaveBeenCalled();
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

  describe('QR siswa', () => {
    it('issues a stable versioned QR for a student without a token', async () => {
      mockPrismaService.siswa.findFirst
        .mockResolvedValueOnce({
          id: 1,
          name: 'John Doe',
          nis: '123',
          status: 'aktif',
          qr_token: null,
        })
        .mockResolvedValueOnce({
          id: 1,
          name: 'John Doe',
          nis: '123',
          status: 'aktif',
          qr_token: '11111111-1111-4111-8111-111111111111',
        })
        .mockResolvedValue({
          id: 1,
          name: 'John Doe',
          nis: '123',
          status: 'aktif',
          qr_token: '11111111-1111-4111-8111-111111111111',
        });
      mockPrismaService.siswa.updateMany.mockResolvedValue({ count: 1 });

      const first = await service.getQr(1, 1);
      const second = await service.getQr(1, 1);

      expect(mockPrismaService.siswa.updateMany).toHaveBeenCalledWith({
        where: { id: 1, sekolah_id: 1, qr_token: null },
        data: {
          qr_token: expect.stringMatching(
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
          ),
        },
      });
      expect(first.qr_payload).toMatch(/^selanga:student:v1:/);
      expect(second.qr_payload).toBe(first.qr_payload);
    });

    it('does not expose a QR outside the active tenant', async () => {
      mockPrismaService.siswa.findFirst.mockResolvedValue(null);

      await expect(service.getQr(2, 1)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(mockPrismaService.siswa.updateMany).not.toHaveBeenCalled();
    });
  });

  describe('preparePrintData', () => {
    const tokenA = '11111111-1111-4111-8111-111111111111';
    const tokenB = '22222222-2222-4222-8222-222222222222';

    it('deduplicates IDs, preserves order, and returns official QR payloads', async () => {
      mockPrismaService.siswa.findMany
        .mockResolvedValueOnce([
          { id: 8, qr_token: null },
          { id: 3, qr_token: tokenB },
        ])
        .mockResolvedValueOnce([
          {
            id: 3,
            name: 'Beta',
            nis: '03',
            photo: null,
            gender: 'perempuan',
            birth_place: 'Banda Aceh',
            birth_date: new Date('2010-05-14T00:00:00.000Z'),
            address: 'Jl. B',
            level: 10,
            status: 'aktif',
            qr_token: tokenB,
            kelas: { id: 2, name: 'X B' },
          },
          {
            id: 8,
            name: 'Alpha',
            nis: '08',
            photo: '/public/sekolah/1/siswa/8.webp',
            gender: 'laki_laki',
            birth_place: null,
            birth_date: null,
            address: null,
            level: 10,
            status: 'aktif',
            qr_token: tokenA,
            kelas: null,
          },
        ]);
      mockPrismaService.siswa.updateMany.mockResolvedValue({ count: 1 });

      const result = await service.preparePrintData(1, [8, 3, 8]);

      expect(result.map((item) => item.id)).toEqual([8, 3]);
      expect(result.map((item) => item.photo)).toEqual([
        '/public/sekolah/1/siswa/8.webp',
        null,
      ]);
      expect(result.map((item) => item.name)).toEqual(['Alpha', 'Beta']);
      expect(result[0]?.qr_payload).toBe(`selanga:student:v1:${tokenA}`);
      expect(result[1]?.qr_payload).toBe(`selanga:student:v1:${tokenB}`);
      expect(mockPrismaService.siswa.findMany).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          where: { sekolah_id: 1, id: { in: [8, 3] } },
        }),
      );
      expect(mockPrismaService.siswa.updateMany).toHaveBeenCalledTimes(1);
      expect(mockPrismaService.siswa.updateMany).toHaveBeenCalledWith({
        where: { id: 8, sekolah_id: 1, qr_token: null },
        data: { qr_token: expect.any(String) },
      });
    });

    it('fails the whole snapshot when any requested ID is unavailable', async () => {
      mockPrismaService.siswa.findMany.mockResolvedValueOnce([
        { id: 8, qr_token: tokenA },
      ]);

      await expect(service.preparePrintData(1, [8, 9])).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(mockPrismaService.siswa.updateMany).not.toHaveBeenCalled();
    });

    it('rejects an invalid or excessive ID batch before querying', async () => {
      await expect(
        service.preparePrintData(
          1,
          Array.from({ length: 501 }, (_, index) => index + 1),
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
      await expect(
        service.preparePrintData(1, [8, -1]),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(mockPrismaService.siswa.findMany).not.toHaveBeenCalled();
    });

    it('does not return a partial snapshot when QR issuance cannot finish', async () => {
      mockPrismaService.siswa.findMany
        .mockResolvedValueOnce([{ id: 8, qr_token: null }])
        .mockResolvedValueOnce([
          {
            id: 8,
            name: 'Alpha',
            nis: null,
            photo: null,
            gender: 'laki_laki',
            birth_place: null,
            birth_date: null,
            address: null,
            level: 10,
            status: 'aktif',
            qr_token: null,
            kelas: null,
          },
        ]);
      mockPrismaService.siswa.updateMany.mockResolvedValue({ count: 0 });

      await expect(service.preparePrintData(1, [8])).rejects.toBeInstanceOf(
        NotFoundException,
      );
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
      mockPrismaService.parent.findFirst.mockResolvedValue({ id: 1 });
      mockPrismaService.tahunAjaran.findFirst.mockResolvedValue({ id: 1 });
      mockPrismaService.siswa.create.mockResolvedValue({ id: 1, ...createDto });

      const result = await service.create(1, createDto);

      expect(result).toBeDefined();
      expect(prisma.siswa.create).toHaveBeenCalled();
    });

    it('should create a new siswa with photo', async () => {
      mockPrismaService.parent.findFirst.mockResolvedValue({ id: 1 });
      mockPrismaService.tahunAjaran.findFirst.mockResolvedValue({ id: 1 });
      const mockFile = {
        originalname: 'photo.jpg',
        buffer: Buffer.from('test'),
      } as Express.Multer.File;
      (fs.existsSync as jest.Mock).mockReturnValue(true);
      (fs.promises.writeFile as jest.Mock).mockResolvedValue(undefined);

      mockPrismaService.siswa.create.mockResolvedValue({
        id: 1,
        ...createDto,
        photo: 'mock/url',
      });

      const result = await service.create(1, createDto, mockFile);

      expect(result).toBeDefined();
      expect(fs.promises.writeFile).toHaveBeenCalled();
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
      (fs.existsSync as jest.Mock).mockReturnValue(true);
      (mockPrismaService.sppSiswa.findFirst as jest.Mock).mockResolvedValue(
        null,
      );
      mockPrismaService.presensiSiswa.findFirst.mockResolvedValue(null);
      mockPrismaService.presensiSiswaUmum.findFirst.mockResolvedValue(null);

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
      (fs.existsSync as jest.Mock).mockReturnValue(true);
      (mockPrismaService.sppSiswa.findFirst as jest.Mock).mockResolvedValue({
        id: 1,
      });

      await expect(service.remove(1, mockSiswa)).rejects.toThrow(
        'Siswa tidak dapat dihapus karena memiliki riwayat pembayaran SPP. Silakan ubah status siswa menjadi \"Keluar\" atau \"Lulus\" sebagai gantinya',
      );
    });

    it('protects a student that already has attendance history', async () => {
      const mockSiswa = { id: 1, sekolah_id: 1 } as SiswaEntity;
      mockPrismaService.presensiSiswa.findFirst.mockResolvedValue({ id: 8 });
      mockPrismaService.presensiSiswaUmum.findFirst.mockResolvedValue(null);
      mockPrismaService.sppSiswa.findFirst.mockResolvedValue(null);

      await expect(service.remove(1, mockSiswa)).rejects.toThrow(
        'memiliki riwayat absensi',
      );
      expect(mockPrismaService.siswa.delete).not.toHaveBeenCalled();
    });
  });

  describe('promote', () => {
    it('should update level and kelas_id', async () => {
      const body = { level: 2, kelas_id: 3 };
      mockPrismaService.kelas.findFirst.mockResolvedValue({ id: 3 });
      mockPrismaService.siswa.update.mockResolvedValue({ id: 1, ...body });

      const result = await service.promote(1, 1, body);

      expect(result.level).toEqual(2);
      expect(prisma.siswa.update).toHaveBeenCalled();
    });

    it('rejects a class owned by another school', async () => {
      mockPrismaService.kelas.findFirst.mockResolvedValue(null);

      await expect(
        service.promote(1, 1, { level: 2, kelas_id: 99 }),
      ).rejects.toThrow('Kelas tidak ditemukan pada sekolah ini');
      expect(prisma.siswa.update).not.toHaveBeenCalled();
    });
  });
});
