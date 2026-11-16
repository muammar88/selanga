import { ConfigService } from '@nestjs/config';

export interface MobileJwtConfig {
  accessSecret: string;
  refreshSecret: string;
  accessExpiresIn: string | number;
  refreshExpiresIn: string | number;
}

const MIN_SECRET_LENGTH = 16;

/**
 * Memvalidasi konfigurasi keamanan mobile saat AuthModule dibuat.
 * Pesan error tidak pernah menyertakan nilai secret.
 */
export function loadMobileJwtConfig(config: ConfigService): MobileJwtConfig {
  const accessSecret = config.get<string>('JWT_SECRET_MOBILE')?.trim();
  const refreshSecret = config.get<string>('JWT_REFRESH_SECRET_MOBILE')?.trim();

  if (!accessSecret || accessSecret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET_MOBILE wajib diisi minimal ${MIN_SECRET_LENGTH} karakter.`,
    );
  }
  if (!refreshSecret || refreshSecret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `JWT_REFRESH_SECRET_MOBILE wajib diisi minimal ${MIN_SECRET_LENGTH} karakter.`,
    );
  }
  if (accessSecret === refreshSecret) {
    throw new Error(
      'JWT_SECRET_MOBILE dan JWT_REFRESH_SECRET_MOBILE harus berbeda.',
    );
  }

  return {
    accessSecret,
    refreshSecret,
    accessExpiresIn: config.get<string>('JWT_EXPIRES_MOBILE') ?? 6000,
    refreshExpiresIn: config.get<string>('JWT_REFRESH_EXPIRES_MOBILE') ?? '7d',
  };
}
