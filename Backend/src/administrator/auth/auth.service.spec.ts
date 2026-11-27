import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { PrismaService } from 'src/prisma/prisma.service';
import { AuditLogService } from 'src/common/audit/audit-log.service';
import { UserService } from '../user/user.service';
import { AdminSessionService } from './admin-session.service';
import { AuthService } from './auth.service';
import { AdminMfaService } from './mfa.service';

jest.mock('bcrypt');

describe('AuthService', () => {
  let service: AuthService;

  const prisma = { admin: { findUnique: jest.fn() } };
  const users = { findOneByUsername: jest.fn() };
  const sessions = {
    issue: jest.fn().mockResolvedValue({
      access_token: 'access',
      refresh_token: 'refresh',
    }),
    verifyRefresh: jest.fn(),
  };
  const mfa = {
    createLoginChallenge: jest.fn(),
    consumeLoginChallenge: jest.fn(),
    cancelChallenge: jest.fn(),
  };
  const audit = { write: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UserService, useValue: users },
        { provide: PrismaService, useValue: prisma },
        { provide: AdminSessionService, useValue: sessions },
        { provide: AdminMfaService, useValue: mfa },
        { provide: AuditLogService, useValue: audit },
      ],
    }).compile();
    service = module.get(AuthService);
  });

  it('issues a full session and audit event for a password-only account', async () => {
    users.findOneByUsername.mockResolvedValue({
      id: 1,
      username: 'admin',
      fullname: 'Admin',
      password: 'hash',
      two_factor_enabled_at: null,
      security_version: 3,
    });
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);

    const result = await service.login({
      username: 'admin',
      password: 'secret',
    });

    expect(result.kind).toBe('authenticated');
    expect(sessions.issue).toHaveBeenCalledWith(
      expect.objectContaining({ id: 1, security_version: 3 }),
      { mfaVerified: false, authMethod: 'password' },
    );
    expect(audit.write).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'LOGIN_SUCCESS' }),
    );
  });

  it('does not issue a session before the second factor is verified', async () => {
    users.findOneByUsername.mockResolvedValue({
      id: 1,
      username: 'admin',
      fullname: 'Admin',
      password: 'hash',
      two_factor_enabled_at: new Date(),
      security_version: 3,
    });
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    mfa.createLoginChallenge.mockResolvedValue({
      challenge: 'opaque-challenge',
      expiresAt: new Date('2026-11-27T10:00:00Z'),
    });

    const result = await service.login({
      username: 'admin',
      password: 'secret',
    });

    expect(result.kind).toBe('two_factor_required');
    expect(sessions.issue).not.toHaveBeenCalled();
    expect(audit.write).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'LOGIN_2FA_REQUIRED' }),
    );
  });

  it('refreshes only a current MFA-backed administrator session', async () => {
    sessions.verifyRefresh.mockResolvedValue({
      sub: 1,
      ver: 3,
      mfa: true,
      auth_method: 'password_totp',
    });
    prisma.admin.findUnique.mockResolvedValue({
      id: 1,
      username: 'admin',
      fullname: 'Admin',
      security_version: 3,
      two_factor_enabled_at: new Date(),
    });

    const result = await service.refreshToken('refresh');

    expect(result.kind).toBe('authenticated');
    expect(sessions.issue).toHaveBeenCalledWith(
      expect.objectContaining({ id: 1 }),
      { mfaVerified: true, authMethod: 'password_totp' },
    );
  });
});
