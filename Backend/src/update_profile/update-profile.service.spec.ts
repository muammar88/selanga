import { ConflictException, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { PrismaService } from 'src/prisma/prisma.service';
import { UpdateProfileService } from './update-profile.service';
import { AdminSessionService } from 'src/administrator/auth/admin-session.service';

jest.mock('bcrypt');

describe('UpdateProfileService', () => {
  let service: UpdateProfileService;
  let prisma: PrismaService;

  const mockPrisma = {
    admin: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    sekolah: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    pegawai: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
  };

  const mockJwtService = {
    signAsync: jest.fn().mockResolvedValue('mock-token'),
  };

  const mockConfigService = {
    get: jest.fn((key: string) => {
      if (key === 'JWT_SECRET') return 'secret';
      if (key === 'JWT_SECRET_SEKOLAH') return 'secret-sekolah';
      return '60s';
    }),
  };
  const mockAdminSessions = {
    issue: jest.fn().mockResolvedValue({
      access_token: 'access',
      refresh_token: 'refresh',
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UpdateProfileService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: AdminSessionService, useValue: mockAdminSessions },
      ],
    }).compile();

    service = module.get<UpdateProfileService>(UpdateProfileService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('updatePegawai (Multitenancy Check)', () => {
    it('should throw NotFoundException if pegawai not in the same school', async () => {
      mockPrisma.pegawai.findFirst.mockResolvedValue(null);

      await expect(
        service.updatePegawai(
          1,
          100,
          { name: 'Hack' },
          { uuid: 'u1', role: 'pegawai' },
        ),
      ).rejects.toThrow(NotFoundException);
    });

    it('should successfully update data if in the same school', async () => {
      const mockPegawai = { id: 100, sekolah_id: 1, username: 'user1' };
      mockPrisma.pegawai.findFirst.mockResolvedValue(mockPegawai); // found
      mockPrisma.pegawai.update.mockResolvedValue({
        ...mockPegawai,
        name: 'Updated',
        sekolah: {
          jwt_secret_sekolah: 'secret-sekolah',
          jwt_secret_expires_sekolah: '1d',
          jwt_refresh_secret_sekolah: 'refresh-secret-sekolah',
          jwt_refresh_secret_expires_sekolah: '7d',
        },
      });

      const result = await service.updatePegawai(
        1,
        100,
        { name: 'Updated' },
        { uuid: 'u1', role: 'pegawai' },
      );

      expect(result.message).toBe('Profil berhasil diperbarui');
      expect(prisma.pegawai.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 100, sekolah_id: 1 }, // Kunci keamanan multitenancy
        }),
      );
    });
  });

  describe('updateAdmin', () => {
    it('should throw ConflictException if username already taken', async () => {
      mockPrisma.admin.findUnique
        .mockResolvedValueOnce({
          id: 1,
          fullname: 'Admin',
          username: 'admin',
          password: 'hash',
          security_version: 0,
        })
        .mockResolvedValueOnce({ id: 2, username: 'taken' }); // existing other user

      await expect(
        service.updateAdmin(1, { username: 'taken' }),
      ).rejects.toThrow(ConflictException);
    });

    it('requires and verifies the current password before changing it', async () => {
      mockPrisma.admin.findUnique.mockResolvedValue({
        id: 1,
        fullname: 'Admin',
        username: 'admin',
        password: 'hashed-current',
        security_version: 0,
      });

      await expect(
        service.updateAdmin(1, {
          password: 'new-password',
          confirmPassword: 'new-password',
        }),
      ).rejects.toThrow('Password saat ini wajib diisi');

      (bcrypt.compare as jest.Mock).mockResolvedValue(false);
      await expect(
        service.updateAdmin(1, {
          currentPassword: 'wrong',
          password: 'new-password',
          confirmPassword: 'new-password',
        }),
      ).rejects.toThrow('Password saat ini tidak sesuai');
      expect(bcrypt.compare).toHaveBeenCalled();
    });
  });

  describe('Security (Serialization Check)', () => {
    it('returns the school-session role with a sanitized profile', async () => {
      mockPrisma.sekolah.findUnique.mockResolvedValue({
        id: 1,
        name: 'Sekolah Uji',
        username: 'sekolah',
        password: 'hashed-secret',
        jwt_secret_sekolah: 'jwt-secret',
      });

      const result = await service.getMeSekolahOrPegawai(1, 'admin');

      expect(result.role).toBe('admin');
      expect(result.name).toBe('Sekolah Uji');
      expect(result.password).toBeUndefined();
      expect(result.jwt_secret_sekolah).toBeUndefined();
    });

    it('returns the employee role from the authenticated school session', async () => {
      mockPrisma.pegawai.findUnique.mockResolvedValue({
        id: 7,
        name: 'Pegawai Uji',
        username: 'pegawai',
        password: 'hashed-secret',
        refresh_token: 'refresh-secret',
        jabatanSekolah: { name: 'Guru' },
      });

      const result = await service.getMeSekolahOrPegawai(7, 'pegawai');

      expect(result.role).toBe('pegawai');
      expect(result.name).toBe('Pegawai Uji');
      expect(result.password).toBeUndefined();
      expect(result.refresh_token).toBeUndefined();
    });

    it('should NOT include password in the returned data', async () => {
      mockPrisma.admin.findUnique.mockResolvedValue({
        id: 1,
        fullname: 'Admin',
        username: 'admin',
        password: 'hashed-secret',
        security_version: 0,
      });
      mockPrisma.admin.update.mockResolvedValue({
        id: 1,
        fullname: 'New Name',
        username: 'admin',
        security_version: 0,
      });

      const result = await service.updateAdmin(1, { fullname: 'New Name' });

      expect(result.data.password).toBeUndefined(); // Password harus ter-exclude
      expect(result.data.fullname).toBeDefined();
    });
  });
});
