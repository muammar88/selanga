import { NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as fs from 'fs';
import { PrismaService } from 'src/prisma/prisma.service';
import { PengaturanUmumService } from './pengaturan-umum.service';

jest.mock('fs', () => ({
  existsSync: jest.fn(),
  mkdirSync: jest.fn(),
  writeFileSync: jest.fn(),
  promises: {
    unlink: jest.fn(),
  },
}));

describe('PengaturanUmumService', () => {
  let service: PengaturanUmumService;
  let prisma: PrismaService;

  const mockPrismaService = {
    sekolah: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PengaturanUmumService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<PengaturanUmumService>(PengaturanUmumService);
    prisma = module.get<PrismaService>(PrismaService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findOne', () => {
    it('should return the school data', async () => {
      const mockSekolah = {
        id: 1,
        name: 'Sekolah A',
        password: 'hashed_password',
      };
      mockPrismaService.sekolah.findUnique.mockResolvedValue(mockSekolah);

      const result = await service.findOne(1);

      expect(result.name).toEqual('Sekolah A');
      expect(result.password).toBeUndefined();
      expect(prisma.sekolah.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it("should throw NotFoundException if school doesn't exist", async () => {
      mockPrismaService.sekolah.findUnique.mockResolvedValue(null);

      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update the school fields', async () => {
      const mockSekolah = { id: 1, name: 'Sekolah A' };
      const updateDto = { name: 'Sekolah B' };

      mockPrismaService.sekolah.findUnique.mockResolvedValue(mockSekolah);
      mockPrismaService.sekolah.update.mockResolvedValue({
        id: 1,
        name: 'Sekolah B',
      });

      const result = await service.update(1, updateDto);

      expect(result.name).toEqual('Sekolah B');
      expect(prisma.sekolah.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { name: 'Sekolah B' },
      });
    });

    it('should update school with logo and icon files', async () => {
      const mockSekolah = {
        id: 1,
        name: 'Sekolah A',
        logo: 'old_logo.webp',
        icon: 'old_icon.png',
      };
      const updateDto = {};
      const mockLogo = {
        originalname: 'new_logo.webp',
        buffer: Buffer.from('logo'),
      } as any;
      const mockIcon = {
        originalname: 'new_icon.png',
        buffer: Buffer.from('icon'),
      } as any;

      mockPrismaService.sekolah.findUnique.mockResolvedValue(mockSekolah);
      mockPrismaService.sekolah.update.mockResolvedValue({
        ...mockSekolah,
        logo: 'new_logo.webp',
        icon: 'new_icon.png',
      });

      (fs.existsSync as jest.Mock).mockReturnValue(true);
      (fs.mkdirSync as jest.Mock).mockReturnValue(undefined);
      (fs.writeFileSync as jest.Mock).mockReturnValue(undefined);
      (fs.promises.unlink as jest.Mock).mockResolvedValue(undefined);

      const result = await service.update(1, updateDto, mockLogo, mockIcon);

      expect(result.logo).toBeDefined();
      expect(result.icon).toBeDefined();
      expect(fs.writeFileSync).toHaveBeenCalledTimes(2);
      expect(fs.promises.unlink).toHaveBeenCalledTimes(2);
      expect(prisma.sekolah.update).toHaveBeenCalled();
    });
  });
});
