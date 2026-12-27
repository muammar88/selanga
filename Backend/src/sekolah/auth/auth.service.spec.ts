import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { createPrismaMock, MockPrismaService } from '../../prisma/prisma.mock';
import { NotFoundException, UnauthorizedException } from '@nestjs/common';

jest.mock('bcrypt');

describe('AuthService', () => {
  let service: AuthService;
  let prismaMock: MockPrismaService;
  let jwtService: JwtService;
  let configService: ConfigService;

  beforeEach(async () => {
    prismaMock = createPrismaMock();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prismaMock },
        {
          provide: JwtService,
          useValue: {
            signAsync: jest.fn(),
            verifyAsync: jest.fn(),
            decode: jest.fn(),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    jwtService = module.get<JwtService>(JwtService);
    configService = module.get<ConfigService>(ConfigService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getCookieDomain', () => {
    it.each([
      ['https://demo.selanga.com', '.selanga.com'],
      ['https://sekolah.sch.id', '.sekolah.sch.id'],
      ['http://localhost:5173', undefined],
    ])('maps %s to %s', async (url, expected) => {
      prismaMock.sekolah.findUnique.mockResolvedValue({
        site: { url },
      } as any);

      await expect(service.getCookieDomain('school-uuid')).resolves.toBe(
        expected,
      );
    });
  });

  describe('login', () => {
    const uuid = 'sekolah-uuid';
    const authDto = {
      username: 'admin',
      password: 'password123',
      role: 'admin',
    };

    it('should throw NotFoundException if admin sekolah not found', async () => {
      prismaMock.sekolah.findUnique.mockResolvedValue(null);
      await expect(service.login(uuid, authDto as any)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should login successfully as admin', async () => {
      const mockSekolah = {
        id: 1,
        username: 'admin',
        password: 'hashed_password',
        name: 'SMA N 1',
        access_token: 'dummy-stored-access',
        refresh_token: 'dummy-stored-refresh',
        jwt_secret_sekolah: 'dummy-jwt-secret',
        jwt_secret_expires_sekolah: '1d',
        jwt_refresh_secret_sekolah: 'dummy-refresh-secret',
        jwt_refresh_secret_expires_sekolah: '7d',
      };
      prismaMock.sekolah.findUnique.mockResolvedValue(mockSekolah as any);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      (jwtService.signAsync as jest.Mock).mockResolvedValue('mock-token');
      (configService.get as jest.Mock).mockReturnValue('1d');

      const result = await service.login(uuid, authDto as any);

      expect(result.access_token).toBe('mock-token');
      expect(result.refresh_token).toBe('mock-token');
      expect(result.data).not.toHaveProperty('access_token');
      expect(result.data).not.toHaveProperty('refresh_token');
      expect(result.data).not.toHaveProperty('jwt_secret_sekolah');
      expect(prismaMock.sekolah.findUnique).toHaveBeenCalled();
    });

    it('should login successfully as pegawai', async () => {
      const pegawaiDto = { ...authDto, role: 'pegawai' };
      const mockPegawai = {
        id: 1,
        sekolah_id: 1,
        username: 'pegawai1',
        password: 'hashed_password',
        name: 'Pegawai 1',
        sekolah: {
          id: 1,
          jwt_secret_sekolah: 'dummy-jwt-secret',
          jwt_secret_expires_sekolah: '1d',
          jwt_refresh_secret_sekolah: 'dummy-refresh-secret',
          jwt_refresh_secret_expires_sekolah: '7d',
          access_token: 'dummy-stored-access',
          refresh_token: 'dummy-stored-refresh',
        },
        userSekolah: [{ groupSekolah: { id: 1 } }],
      };
      prismaMock.pegawai.findFirst.mockResolvedValue(mockPegawai as any);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      (jwtService.signAsync as jest.Mock).mockResolvedValue('mock-token');

      const result = await service.login(uuid, pegawaiDto as any);

      expect(result.access_token).toBe('mock-token');
      expect((result.data as any).sekolah).not.toHaveProperty('access_token');
      expect((result.data as any).sekolah).not.toHaveProperty('refresh_token');
      expect(prismaMock.pegawai.findFirst).toHaveBeenCalled();
    });

    it('should throw UnauthorizedException if password incorrect', async () => {
      prismaMock.sekolah.findUnique.mockResolvedValue({
        password: 'hashed',
      } as any);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(service.login(uuid, authDto as any)).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('refreshToken', () => {
    it('should refresh token successfully', async () => {
      const mockPayload = {
        id: 1,
        username: 'admin',
        role: 'admin',
        name: 'Admin',
      };
      (jwtService.decode as jest.Mock).mockReturnValue({
        ...mockPayload,
        uuid: 'sekolah-uuid',
      });
      (jwtService.verifyAsync as jest.Mock).mockResolvedValue(mockPayload);
      (jwtService.signAsync as jest.Mock).mockResolvedValue('new-token');
      prismaMock.sekolah.findUnique.mockResolvedValue({
        uuid: 'sekolah-uuid',
        jwt_secret_sekolah: 'dummy-jwt-secret',
        jwt_secret_expires_sekolah: '1d',
        jwt_refresh_secret_sekolah: 'dummy-refresh-secret',
        jwt_refresh_secret_expires_sekolah: '7d',
        site: { url: 'dummy.selanga.test' },
      } as any);

      const result = await service.refreshToken('old-refresh-token');

      expect(result.access_token).toBe('new-token');
      expect(result.refresh_token).toBe('new-token');
    });

    it('should throw UnauthorizedException if token invalid', async () => {
      (jwtService.verifyAsync as jest.Mock).mockRejectedValue(new Error());
      await expect(service.refreshToken('invalid-token')).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });
});
