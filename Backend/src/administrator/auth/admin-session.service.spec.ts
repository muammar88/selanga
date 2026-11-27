import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { AdminSessionService } from './admin-session.service';

describe('AdminSessionService', () => {
  const config = {
    get: jest.fn((key: string) => {
      if (key === 'JWT_SECRET') return 'access-secret';
      if (key === 'JWT_REFRESH_SECRET') return 'refresh-secret';
      if (key === 'JWT_EXPIRES') return '1h';
      if (key === 'JWT_REFRESH_EXPIRES') return '7d';
      if (key === 'NODE_ENV') return 'test';
      return undefined;
    }),
  } as unknown as ConfigService;
  const jwt = new JwtService();
  const service = new AdminSessionService(jwt, config);

  it('issues typed access and refresh tokens with separate secrets', async () => {
    const tokens = await service.issue(
      {
        id: 7,
        username: 'admin',
        fullname: 'Admin Uji',
        security_version: 4,
      },
      { mfaVerified: true, authMethod: 'password_totp' },
    );

    const access = await jwt.verifyAsync(tokens.access_token, {
      secret: 'access-secret',
    });
    const refresh = await jwt.verifyAsync(tokens.refresh_token, {
      secret: 'refresh-secret',
    });
    expect(access).toMatchObject({
      sub: 7,
      type: 'access',
      aud: 'selanga-administrator',
      ver: 4,
      mfa: true,
    });
    expect(refresh).toMatchObject({
      sub: 7,
      type: 'refresh',
      ver: 4,
      mfa: true,
    });
    await expect(
      jwt.verifyAsync(tokens.access_token, { secret: 'refresh-secret' }),
    ).rejects.toBeDefined();
  });

  it('rejects an access token presented as refresh', async () => {
    const access = await jwt.signAsync(
      {
        sub: 7,
        type: 'access',
        aud: 'selanga-administrator',
        iss: 'selanga-api',
        ver: 0,
        mfa: false,
      },
      { secret: 'refresh-secret' },
    );
    await expect(service.verifyRefresh(access)).rejects.toThrow(
      'Refresh sesi tidak valid',
    );
  });

  it('treats numeric environment strings as seconds instead of milliseconds', async () => {
    const numericConfig = {
      get: jest.fn((key: string) => {
        if (key === 'JWT_SECRET') return 'access-secret';
        if (key === 'JWT_REFRESH_SECRET') return 'refresh-secret';
        if (key === 'JWT_EXPIRES') return '3600';
        if (key === 'JWT_REFRESH_EXPIRES') return '7200';
        if (key === 'NODE_ENV') return 'test';
        return undefined;
      }),
    } as unknown as ConfigService;
    const numericService = new AdminSessionService(jwt, numericConfig);

    const tokens = await numericService.issue(
      {
        id: 7,
        username: 'admin',
        fullname: 'Admin Uji',
        security_version: 4,
      },
      { mfaVerified: false },
    );
    const access = jwt.decode(tokens.access_token) as {
      iat: number;
      exp: number;
    };
    const refresh = jwt.decode(tokens.refresh_token) as {
      iat: number;
      exp: number;
    };

    expect(access.exp - access.iat).toBe(3600);
    expect(refresh.exp - refresh.iat).toBe(7200);
  });
});
