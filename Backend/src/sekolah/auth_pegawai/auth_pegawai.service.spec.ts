import { UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthPegawaiService } from './auth_pegawai.service';

describe('AuthPegawaiService account status', () => {
  it('rejects refresh tokens for a different school before looking up accounts', async () => {
    const prisma = { sekolah: { findUnique: jest.fn() } };
    const jwt = { decode: jest.fn().mockReturnValue({ uuid: 'school-a' }), verifyAsync: jest.fn() };
    const service = new AuthPegawaiService(prisma as any, jwt as any);
    await expect(service.refreshToken('refresh', 'school-b')).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.sekolah.findUnique).not.toHaveBeenCalled();
    expect(jwt.verifyAsync).not.toHaveBeenCalled();
  });

  it('rejects a verified admin refresh token on employee auth', async () => {
    const prisma = {
      sekolah: { findUnique: jest.fn().mockResolvedValue({ id: 1, jwt_refresh_secret_sekolah: 'secret' }) },
      pegawai: { findUnique: jest.fn() },
    };
    const jwt = {
      decode: jest.fn().mockReturnValue({ uuid: 'school-a' }),
      verifyAsync: jest.fn().mockResolvedValue({ uuid: 'school-a', role: 'admin', id: 2 }),
    };
    const service = new AuthPegawaiService(prisma as any, jwt as any);
    await expect(service.refreshToken('refresh', 'school-a')).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.pegawai.findUnique).not.toHaveBeenCalled();
  });

  it.each([
    ['https://sekolah.sch.id', '.sekolah.sch.id'],
    ['https://portal.sekolah.sch.id/path', '.sekolah.sch.id'],
    ['https://sekolah.example.co.id', '.example.co.id'],
    ['https://school.example.com', '.example.com'],
    ['localhost', undefined],
    ['http://127.0.0.1:3000', undefined],
  ])('derives a browser-safe cookie domain from %s', async (url, expected) => {
    const prisma = {
      sekolah: {
        findUnique: jest.fn().mockResolvedValue({
          site: { url },
        }),
      },
    };
    const service = new AuthPegawaiService(
      prisma as any,
      {} as any,
    );

    await expect(service.getCookieDomain('school-uuid')).resolves.toBe(expected);
  });

  it('rejects an inactive account before issuing employee tokens', async () => {
    const prisma = {
      sekolah: {
        findUnique: jest.fn().mockResolvedValue({
          id: 10,
          uuid: 'school-uuid',
          site: null,
          jwt_secret_sekolah: 'access-secret',
          jwt_secret_expires_sekolah: '1h',
          jwt_refresh_secret_sekolah: 'refresh-secret',
          jwt_refresh_secret_expires_sekolah: '7d',
        }),
      },
      pegawai: {
        findFirst: jest.fn().mockResolvedValue({
          id: 7,
          sekolah_id: 10,
          username: 'pegawai',
          password: 'hashed',
          status_aktif: 'nonaktif',
        }),
      },
    };
    const jwt = { signAsync: jest.fn() };
    const service = new AuthPegawaiService(prisma as any, jwt as any);

    await expect(
      service.login('school-uuid', {
        username: 'pegawai',
        password: 'secret',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(jwt.signAsync).not.toHaveBeenCalled();
  });

  it('issues web tokens for the existing active mobile account', async () => {
    const password = await bcrypt.hash('secret', 4);
    const prisma = {
      sekolah: {
        findUnique: jest.fn().mockResolvedValue({
          id: 10,
          uuid: 'school-uuid',
          site: { url: 'https://school.example' },
          jwt_secret_sekolah: 'access-secret',
          jwt_secret_expires_sekolah: '1h',
          jwt_refresh_secret_sekolah: 'refresh-secret',
          jwt_refresh_secret_expires_sekolah: '7d',
        }),
      },
      pegawai: {
        findFirst: jest.fn().mockResolvedValue({
          id: 7,
          sekolah_id: 10,
          username: 'pegawai',
          name: 'Pegawai Uji',
          password,
          status_aktif: 'aktif',
          refresh_token: null,
          created_at: new Date(),
          updated_at: new Date(),
        }),
      },
    };
    const jwt = {
      signAsync: jest
        .fn()
        .mockResolvedValueOnce('access-token')
        .mockResolvedValueOnce('refresh-token'),
    };
    const service = new AuthPegawaiService(prisma as any, jwt as any);

    const result = await service.login('school-uuid', {
      username: 'pegawai',
      password: 'secret',
    });

    expect(result.access_token).toBe('access-token');
    expect(result.refresh_token).toBe('refresh-token');
    expect(result.data).not.toHaveProperty('password');
    expect(prisma.pegawai.findFirst).toHaveBeenCalledWith({
      where: { username: 'pegawai', sekolah_id: 10 },
    });
  });
});
