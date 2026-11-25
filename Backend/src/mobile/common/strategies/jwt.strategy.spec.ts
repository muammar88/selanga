import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthService, MobileJwtPayload } from '../../auth/auth.service';
import { JwtMobileStrategy } from './jwt.strategy';

describe('JwtMobileStrategy', () => {
  const payload: MobileJwtPayload = {
    user_id: 7,
    user_uuid: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    school_id: 10,
    school_uuid: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    username: 'pegawai-a',
    name: 'Pegawai A',
    token_type: 'access',
    jti: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  };
  const config = {
    get: (key: string) =>
      ({
        JWT_SECRET_MOBILE: 'access-secret-mobile-123',
        JWT_REFRESH_SECRET_MOBILE: 'refresh-secret-mobile-456',
      })[key],
  } as ConfigService;

  it('memuat ulang pegawai berdasarkan user dan sekolah dari claim', async () => {
    const authService = {
      isAccessSessionActive: jest.fn().mockResolvedValue(true),
      findPegawaiByTokenIdentity: jest.fn().mockResolvedValue({
        id: 7,
        uuid: payload.user_uuid,
        username: payload.username,
        name: payload.name,
        status_aktif: 'aktif',
        sekolah_id: 10,
        sekolah: {
          id: 10,
          uuid: payload.school_uuid,
          name: 'Sekolah A',
          logo: null,
          primary_color: '#0f2155',
          secondary_color: '#ffffff',
        },
      }),
    };
    const strategy = new JwtMobileStrategy(
      config,
      authService as unknown as AuthService,
    );

    const result = await strategy.validate(payload);

    expect(authService.findPegawaiByTokenIdentity).toHaveBeenCalledWith(
      payload,
    );
    expect(result).toMatchObject({
      id: 7,
      role: 'pegawai',
      sekolah_id: 10,
      sekolah_uuid: payload.school_uuid,
      user: {
        role: 'pegawai',
      },
    });
  });

  it('menolak pegawai yang tidak lagi terkait sekolah claim', async () => {
    const authService = {
      isAccessSessionActive: jest.fn().mockResolvedValue(true),
      findPegawaiByTokenIdentity: jest.fn().mockResolvedValue(null),
    };
    const strategy = new JwtMobileStrategy(
      config,
      authService as unknown as AuthService,
    );

    await expect(strategy.validate(payload)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('menolak refresh token sebagai bearer access token', async () => {
    const authService = {
      isAccessSessionActive: jest.fn().mockResolvedValue(true),
      findPegawaiByTokenIdentity: jest.fn(),
    };
    const strategy = new JwtMobileStrategy(
      config,
      authService as unknown as AuthService,
    );

    await expect(
      strategy.validate({ ...payload, token_type: 'refresh' }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('menolak token web tanpa penanda access token mobile', async () => {
    const authService = {
      isAccessSessionActive: jest.fn().mockResolvedValue(true),
      findPegawaiByTokenIdentity: jest.fn(),
    };
    const strategy = new JwtMobileStrategy(
      config,
      authService as unknown as AuthService,
    );

    await expect(
      strategy.validate({
        ...payload,
        token_type: undefined,
      } as unknown as MobileJwtPayload),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(authService.isAccessSessionActive).not.toHaveBeenCalled();
  });

  it('menolak access token dari sesi mobile yang sudah dicabut', async () => {
    const authService = {
      isAccessSessionActive: jest.fn().mockResolvedValue(false),
      findPegawaiByTokenIdentity: jest.fn(),
    };
    const strategy = new JwtMobileStrategy(
      config,
      authService as unknown as AuthService,
    );

    await expect(strategy.validate(payload)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(authService.findPegawaiByTokenIdentity).not.toHaveBeenCalled();
  });

  it('menolak pegawai yang sudah tidak aktif', async () => {
    const authService = {
      isAccessSessionActive: jest.fn().mockResolvedValue(true),
      findPegawaiByTokenIdentity: jest.fn().mockResolvedValue({
        id: 7,
        uuid: payload.user_uuid,
        username: payload.username,
        name: payload.name,
        status_aktif: 'nonaktif',
        sekolah_id: 10,
        sekolah: {
          id: 10,
          uuid: payload.school_uuid,
          name: 'Sekolah A',
          logo: null,
          primary_color: '#0f2155',
          secondary_color: '#ffffff',
        },
      }),
    };
    const strategy = new JwtMobileStrategy(
      config,
      authService as unknown as AuthService,
    );

    await expect(strategy.validate(payload)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
