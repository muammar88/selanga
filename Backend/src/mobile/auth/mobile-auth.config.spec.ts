import { ConfigService } from '@nestjs/config';
import { loadMobileJwtConfig } from './mobile-auth.config';

describe('loadMobileJwtConfig', () => {
  const valid = {
    JWT_SECRET_MOBILE: 'access-secret-mobile-123',
    JWT_REFRESH_SECRET_MOBILE: 'refresh-secret-mobile-456',
    JWT_EXPIRES_MOBILE: '6000',
    JWT_REFRESH_EXPIRES_MOBILE: '7d',
  };

  it('mengembalikan konfigurasi valid', () => {
    const config = {
      get: (key: string) => valid[key as keyof typeof valid],
    } as ConfigService;

    expect(loadMobileJwtConfig(config)).toEqual({
      accessSecret: valid.JWT_SECRET_MOBILE,
      refreshSecret: valid.JWT_REFRESH_SECRET_MOBILE,
      accessExpiresIn: '6000',
      refreshExpiresIn: '7d',
    });
  });

  it.each(['JWT_SECRET_MOBILE', 'JWT_REFRESH_SECRET_MOBILE'])(
    'gagal startup bila %s tidak tersedia',
    (missingKey) => {
      const values = { ...valid, [missingKey]: '' };
      const config = {
        get: (key: string) => values[key as keyof typeof values],
      } as ConfigService;

      expect(() => loadMobileJwtConfig(config)).toThrow(missingKey);
    },
  );
});
