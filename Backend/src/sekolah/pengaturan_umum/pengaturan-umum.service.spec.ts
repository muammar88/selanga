import { NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { instanceToPlain } from 'class-transformer';
import * as fs from 'fs';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  SETTINGS_ENCRYPTION_KEY_ENV,
  SETTINGS_ENCRYPTION_KEY_VERSION_ENV,
  SettingsSecretEncryption,
} from '../../common/security/settings-secret-encryption';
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
  let configService: ConfigService;
  const encryptionKey = Buffer.alloc(32, 5).toString('base64');
  const encryption = new SettingsSecretEncryption(
    encryptionKey,
    'service-test',
  );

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
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === SETTINGS_ENCRYPTION_KEY_ENV) return encryptionKey;
              if (key === SETTINGS_ENCRYPTION_KEY_VERSION_ENV) {
                return 'service-test';
              }
              return undefined;
            }),
          },
        },
      ],
    }).compile();

    service = module.get<PengaturanUmumService>(PengaturanUmumService);
    prisma = module.get<PrismaService>(PrismaService);
    configService = module.get<ConfigService>(ConfigService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findOne', () => {
    it('should return only public settings and token flags', async () => {
      const mockSekolah = {
        id: 1,
        name: 'Sekolah A',
        password: 'hashed_password',
        access_token: 'dummy-encrypted-access',
        refresh_token: null,
        timezone: 'Asia/Makassar',
      };
      mockPrismaService.sekolah.findUnique.mockResolvedValue(mockSekolah);

      const result = await service.findOne(1);
      const response = instanceToPlain(result);

      expect(result.name).toEqual('Sekolah A');
      expect(result.password).toBeUndefined();
      expect(result.access_token).toBeUndefined();
      expect(result.refresh_token).toBeUndefined();
      expect(response.has_access_token).toBe(true);
      expect(response.has_refresh_token).toBe(false);
      expect(response.timezone).toBe('Asia/Makassar');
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

    it('updates and exposes the supported school timezone', async () => {
      mockPrismaService.sekolah.findUnique.mockResolvedValue({ id: 1 });
      mockPrismaService.sekolah.update.mockResolvedValue({
        id: 1,
        timezone: 'Asia/Jayapura',
      });

      const result = await service.update(1, { timezone: 'Asia/Jayapura' });

      expect(result.timezone).toBe('Asia/Jayapura');
      expect(mockPrismaService.sekolah.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { timezone: 'Asia/Jayapura' },
      });
    });

    it('maps every form field and preserves zero-valued coordinates and radius', async () => {
      const dto = {
        name: 'Sekolah Lengkap',
        tagline: 'Tagline Uji',
        alamat: 'Jalan Uji',
        kabupaten_kota: 'Kota Uji',
        primary_color: '#7C3AED',
        secondary_color: '#0F766E',
        latitude: 0,
        longitude: -0.25,
        attendance_radius: 0,
        description: 'Deskripsi Uji',
        timezone: 'Asia/Makassar',
        facebook_url: 'https://facebook.example.test',
        instagram_url: 'https://instagram.example.test',
        youtube_url: 'https://youtube.example.test',
        twitter_url: 'https://twitter.example.test',
        tiktok_url: 'https://tiktok.example.test',
        whatsapp_number: '628123456789',
        operational_hours: '07:00-16:00',
      };
      const updated = {
        id: 17,
        ...dto,
        logo: '/public/sekolah/17/logo/logo.webp',
        icon: '/public/sekolah/17/icon/icon.png',
        meta: { colors: { primary: '#000000' } },
        access_token: 'dummy-encrypted-access',
        refresh_token: null,
      };
      mockPrismaService.sekolah.findUnique.mockResolvedValue({ id: 17 });
      mockPrismaService.sekolah.update.mockResolvedValue(updated);

      const result = await service.update(17, dto);

      expect(prisma.sekolah.update).toHaveBeenCalledWith({
        where: { id: 17 },
        data: dto,
      });
      expect(result).toMatchObject({
        ...dto,
        logo: '/public/sekolah/17/logo/logo.webp',
        icon: '/public/sekolah/17/icon/icon.png',
        has_access_token: true,
        has_refresh_token: false,
      });
      expect(result.primary_color).toBe('#7C3AED');
      expect(result.secondary_color).toBe('#0F766E');
      expect(instanceToPlain(result)).not.toHaveProperty('access_token');
      expect(instanceToPlain(result)).not.toHaveProperty('refresh_token');
    });

    it('writes null when optional coordinate and radius fields are cleared', async () => {
      mockPrismaService.sekolah.findUnique.mockResolvedValue({ id: 17 });
      mockPrismaService.sekolah.update.mockResolvedValue({
        id: 17,
        latitude: null,
        longitude: null,
        attendance_radius: null,
      });

      const result = await service.update(17, {
        latitude: null,
        longitude: null,
        attendance_radius: null,
      });

      expect(prisma.sekolah.update).toHaveBeenCalledWith({
        where: { id: 17 },
        data: {
          latitude: null,
          longitude: null,
          attendance_radius: null,
        },
      });
      expect(result.latitude).toBeNull();
      expect(result.longitude).toBeNull();
      expect(result.attendance_radius).toBeNull();
    });

    it('should encrypt only the replacement token', async () => {
      const mockSekolah = {
        id: 1,
        name: 'Sekolah A',
        access_token: 'dummy-old-access',
        refresh_token: 'dummy-old-refresh',
      };
      mockPrismaService.sekolah.findUnique.mockResolvedValue(mockSekolah);
      mockPrismaService.sekolah.update.mockResolvedValue({
        ...mockSekolah,
        access_token: 'ciphertext-from-update',
      });

      await service.update(1, {
        name: 'Sekolah B',
        access_token: 'dummy-new-access',
        refresh_token: '',
      });

      const updateCall = mockPrismaService.sekolah.update.mock.calls[0][0];
      expect(updateCall.data.name).toBe('Sekolah B');
      expect(updateCall.data.refresh_token).toBeUndefined();
      expect(updateCall.data.access_token).not.toBe('dummy-new-access');
      expect(encryption.decrypt(updateCall.data.access_token)).toBe(
        'dummy-new-access',
      );
    });

    it('should preserve both tokens when they are not replaced', async () => {
      const mockSekolah = {
        id: 1,
        name: 'Sekolah A',
        access_token: 'dummy-encrypted-access',
        refresh_token: 'dummy-encrypted-refresh',
      };
      mockPrismaService.sekolah.findUnique.mockResolvedValue(mockSekolah);
      mockPrismaService.sekolah.update.mockResolvedValue({
        ...mockSekolah,
        name: 'Sekolah B',
      });

      const result = await service.update(1, {
        name: 'Sekolah B',
        access_token: '',
      });

      expect(prisma.sekolah.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { name: 'Sekolah B' },
      });
      expect(result.has_access_token).toBe(true);
      expect(result.has_refresh_token).toBe(true);
    });

    it('should fail before writing when the encryption key is missing', async () => {
      mockPrismaService.sekolah.findUnique.mockResolvedValue({
        id: 1,
        access_token: null,
        refresh_token: null,
      });
      (configService.get as jest.Mock).mockImplementation((key: string) =>
        key === SETTINGS_ENCRYPTION_KEY_VERSION_ENV
          ? 'service-test'
          : undefined,
      );

      await expect(
        service.update(1, {
          access_token: 'dummy-new-access',
        }),
      ).rejects.toThrow('Gagal memperbarui data sekolah');

      expect(prisma.sekolah.update).not.toHaveBeenCalled();
    });

    it('should not return stored token fields after an update', async () => {
      const mockSekolah = {
        id: 1,
        name: 'Sekolah A',
        access_token: 'dummy-encrypted-access',
        refresh_token: 'dummy-encrypted-refresh',
      };
      mockPrismaService.sekolah.findUnique.mockResolvedValue(mockSekolah);
      mockPrismaService.sekolah.update.mockResolvedValue(mockSekolah);

      const result = await service.update(1, { name: 'Sekolah A' });
      const response = instanceToPlain(result);

      expect(response).not.toHaveProperty('access_token');
      expect(response).not.toHaveProperty('refresh_token');
      expect(JSON.stringify(response)).not.toContain('dummy-encrypted-access');
      expect(JSON.stringify(response)).not.toContain('dummy-encrypted-refresh');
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

  describe('updateMeta', () => {
    it('should preserve settings and omit stored token fields', async () => {
      const mockSekolah = {
        id: 1,
        name: 'Sekolah A',
        meta: {},
        access_token: 'dummy-encrypted-access',
        refresh_token: 'dummy-encrypted-refresh',
      };
      mockPrismaService.sekolah.findUnique.mockResolvedValue(mockSekolah);
      mockPrismaService.sekolah.update.mockResolvedValue({
        ...mockSekolah,
        meta: { hero: { headline_prefix: 'Dummy' } },
      });

      const result = await service.updateMeta(1, {
        hero: { headline_prefix: 'Dummy' },
      });
      const response = instanceToPlain(result);

      expect(response.has_access_token).toBe(true);
      expect(response.has_refresh_token).toBe(true);
      expect(response).not.toHaveProperty('access_token');
      expect(response).not.toHaveProperty('refresh_token');
    });
  });
});
