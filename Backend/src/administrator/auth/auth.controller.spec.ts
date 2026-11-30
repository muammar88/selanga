import { Test, TestingModule } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import { AuthController } from './auth.controller';
import { AdminSessionService } from './admin-session.service';
import { AuthService } from './auth.service';
import { AdminMfaService } from './mfa.service';
import { JwtAdminAuthGuard } from '../common/guards/jwt-auth.guard';

describe('AuthController', () => {
  let controller: AuthController;
  const authService = {
    login: jest.fn(),
    refreshToken: jest.fn(),
    cancelTwoFactor: jest.fn(),
    auditLogout: jest.fn(),
  };
  const sessions = {
    clearSessionCookies: jest.fn(),
    setSessionCookies: jest.fn(),
    clearChallengeCookie: jest.fn(),
    cookieOptions: jest.fn(() => ({ httpOnly: true, path: '/' })),
    issue: jest.fn(),
  };
  const mfa = {
    status: jest.fn(),
    setup: jest.fn(),
    enable: jest.fn(),
    regenerateRecovery: jest.fn(),
    disable: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: AdminSessionService, useValue: sessions },
        { provide: AdminMfaService, useValue: mfa },
      ],
    })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(JwtAdminAuthGuard)
      .useValue({ canActivate: () => true })
      .compile();
    controller = module.get(AuthController);
  });

  it('sets full cookies only for an authenticated login', async () => {
    authService.login.mockResolvedValue({
      kind: 'authenticated',
      tokens: { access_token: 'access', refresh_token: 'refresh' },
      data: { id: 1, username: 'admin', fullname: 'Admin' },
    });
    const response = {
      cookie: jest.fn(),
      clearCookie: jest.fn(),
    } as any;

    const result = await controller.login(
      { username: 'admin', password: 'secret' },
      response,
    );

    expect(sessions.setSessionCookies).toHaveBeenCalledWith(response, {
      access_token: 'access',
      refresh_token: 'refresh',
    });
    expect(result.data.status).toBe('authenticated');
  });

  it('sets only an opaque challenge cookie when 2FA is required', async () => {
    authService.login.mockResolvedValue({
      kind: 'two_factor_required',
      challenge: 'opaque',
      expiresAt: '2026-11-27T03:05:00.000Z',
    });
    const response = { cookie: jest.fn(), clearCookie: jest.fn() } as any;

    const result = await controller.login(
      { username: 'admin', password: 'secret' },
      response,
    );

    expect(sessions.setSessionCookies).not.toHaveBeenCalled();
    expect(response.cookie).toHaveBeenCalledWith(
      'admin-2fa-challenge',
      'opaque',
      expect.objectContaining({ httpOnly: true }),
    );
    expect(JSON.stringify(result)).not.toContain('opaque');
  });

  it('refreshes from the refresh cookie and sets both renewed cookies', async () => {
    authService.refreshToken.mockResolvedValue({
      kind: 'authenticated',
      tokens: { access_token: 'new-access', refresh_token: 'new-refresh' },
      data: { id: 1, username: 'admin', fullname: 'Admin' },
    });
    const response = { cookie: jest.fn(), clearCookie: jest.fn() } as any;

    await controller.refresh(
      { cookies: { 'token-admin-refresh': 'old-refresh' } } as any,
      response,
    );

    expect(authService.refreshToken).toHaveBeenCalledWith('old-refresh');
    expect(sessions.setSessionCookies).toHaveBeenCalledWith(response, {
      access_token: 'new-access',
      refresh_token: 'new-refresh',
    });
  });
});
