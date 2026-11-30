import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Response } from 'express';

export const ADMIN_ACCESS_COOKIE = 'token-admin';
export const ADMIN_REFRESH_COOKIE = 'token-admin-refresh';
export const ADMIN_CHALLENGE_COOKIE = 'admin-2fa-challenge';

export interface AdminAccessPayload {
  sub: number;
  username: string;
  fullname: string;
  type: 'access';
  aud: string;
  iss: string;
  ver: number;
  mfa: boolean;
  auth_method: 'password' | 'password_totp' | 'password_recovery';
}

export interface AdminRefreshPayload {
  sub: number;
  type: 'refresh';
  aud: string;
  iss: string;
  ver: number;
  mfa: boolean;
  auth_method: 'password' | 'password_totp' | 'password_recovery';
}

export interface AdminSessionIdentity {
  id: number;
  username: string;
  fullname: string;
  security_version: number;
}

@Injectable()
export class AdminSessionService {
  private readonly issuer = 'selanga-api';
  private readonly audience = 'selanga-administrator';

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async issue(
    admin: AdminSessionIdentity,
    options: {
      mfaVerified: boolean;
      authMethod?: AdminAccessPayload['auth_method'];
    },
  ) {
    const base = {
      sub: admin.id,
      aud: this.audience,
      iss: this.issuer,
      ver: admin.security_version,
      mfa: options.mfaVerified,
      auth_method: options.authMethod ?? 'password',
    };

    const access_token = await this.jwtService.signAsync(
      {
        ...base,
        username: admin.username,
        fullname: admin.fullname,
        type: 'access',
      },
      {
        secret: this.requiredConfig('JWT_SECRET'),
        expiresIn: this.expiresIn('JWT_EXPIRES', '1h') as any,
      },
    );
    const refresh_token = await this.jwtService.signAsync(
      { ...base, type: 'refresh' },
      {
        secret: this.requiredConfig('JWT_REFRESH_SECRET'),
        expiresIn: this.expiresIn('JWT_REFRESH_EXPIRES', '7d') as any,
      },
    );

    return { access_token, refresh_token };
  }

  async verifyRefresh(token: string): Promise<AdminRefreshPayload> {
    if (!token) throw new UnauthorizedException('Refresh sesi tidak tersedia');
    try {
      const payload =
        await this.jwtService.verifyAsync<AdminRefreshPayload>(token, {
          secret: this.requiredConfig('JWT_REFRESH_SECRET'),
          audience: this.audience,
          issuer: this.issuer,
        });
      if (
        payload.type !== 'refresh' ||
        !Number.isSafeInteger(payload.sub) ||
        typeof payload.ver !== 'number'
      ) {
        throw new UnauthorizedException('Refresh sesi tidak valid');
      }
      return payload;
    } catch {
      throw new UnauthorizedException('Refresh sesi tidak valid');
    }
  }

  cookieOptions(kind: 'access' | 'refresh' | 'challenge') {
    return {
      httpOnly: true,
      secure: this.isProduction(),
      sameSite: (this.isProduction() ? 'strict' : 'lax') as
        | 'strict'
        | 'lax',
      domain: this.cookieDomain(),
      path: '/',
      ...(kind === 'challenge' ? { maxAge: 5 * 60 * 1000 } : {}),
    };
  }

  setSessionCookies(
    response: Response,
    tokens: { access_token: string; refresh_token: string },
  ) {
    response.cookie(
      ADMIN_ACCESS_COOKIE,
      tokens.access_token,
      this.cookieOptions('access'),
    );
    response.cookie(
      ADMIN_REFRESH_COOKIE,
      tokens.refresh_token,
      this.cookieOptions('refresh'),
    );
    response.clearCookie(
      ADMIN_CHALLENGE_COOKIE,
      this.cookieOptions('challenge'),
    );
  }

  clearSessionCookies(response: Response) {
    this.clearCookieEverywhere(response, ADMIN_ACCESS_COOKIE, 'access');
    this.clearCookieEverywhere(response, ADMIN_REFRESH_COOKIE, 'refresh');
    this.clearCookieEverywhere(
      response,
      ADMIN_CHALLENGE_COOKIE,
      'challenge',
    );
  }

  clearChallengeCookie(response: Response) {
    this.clearCookieEverywhere(response, ADMIN_CHALLENGE_COOKIE, 'challenge');
  }

  private clearCookieEverywhere(
    response: Response,
    name: string,
    kind: 'access' | 'refresh' | 'challenge',
  ) {
    const options = this.cookieOptions(kind);
    response.clearCookie(name, options);
    response.clearCookie(name, { ...options, domain: undefined });
    for (const legacyDomain of ['.selanga.local', '.selanga.com']) {
      if (legacyDomain !== options.domain) {
        response.clearCookie(name, { ...options, domain: legacyDomain });
      }
    }
  }

  private cookieDomain(): string | undefined {
    const configured = this.configService
      .get<string>('ADMIN_COOKIE_DOMAIN')
      ?.trim();
    if (configured) return configured;
    return this.isProduction() ? '.selanga.com' : undefined;
  }

  private isProduction() {
    return this.configService.get<string>('NODE_ENV') === 'production';
  }

  private requiredConfig(name: string): string {
    const value = this.configService.get<string>(name)?.trim();
    if (!value) throw new UnauthorizedException('Konfigurasi sesi tidak valid');
    return value;
  }

  private expiresIn(name: string, fallback: string): string | number {
    const configured = this.configService.get<string | number>(name);
    if (typeof configured === 'number') {
      return Number.isFinite(configured) && configured > 0
        ? configured
        : fallback;
    }
    const normalized = configured?.trim();
    if (!normalized) return fallback;
    return /^\d+$/.test(normalized) ? Number(normalized) : normalized;
  }
}
