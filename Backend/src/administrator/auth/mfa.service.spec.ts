import { ConfigService } from '@nestjs/config';
import { authenticator } from 'otplib';
import * as bcrypt from 'bcrypt';
import { AuditLogService } from 'src/common/audit/audit-log.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { AdminMfaService } from './mfa.service';
import { TotpService } from './totp.service';

describe('AdminMfaService lifecycle', () => {
  beforeAll(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-11-27T03:00:00.000Z'));
  });
  afterAll(() => {
    jest.useRealTimers();
  });

  it('requires the first valid TOTP before enabling and stores recovery hashes', async () => {
    const encryptionKey = Buffer.alloc(32, 7).toString('base64');
    const admin = {
      id: 1,
      username: 'admin',
      fullname: 'Admin Uji',
      password: await bcrypt.hash('password', 4),
      security_version: 0,
      is_active: true,
      system_role: 'ADMINISTRATOR',
      group_id: null,
      two_factor_enabled_at: null,
      pending_totp_secret: null as string | null,
      pending_totp_setup_id: null as string | null,
      pending_totp_expires_at: null as Date | null,
    };
    const prisma = {
      admin: {
        findUnique: jest.fn(async () => admin),
        update: jest.fn(async ({ data }: any) => {
          Object.assign(admin, data);
          return admin;
        }),
      },
      adminRecoveryCode: { createMany: jest.fn() },
      $transaction: jest.fn(async (operation: any) => {
        const tx = {
          $queryRaw: jest.fn(),
          admin: {
            findUnique: jest.fn(async () => admin),
            update: jest.fn(async ({ data }: any) => ({
              id: 1,
              username: 'admin',
              fullname: 'Admin Uji',
              security_version:
                typeof data.security_version === 'object'
                  ? admin.security_version + 1
                  : admin.security_version,
            })),
          },
          adminRecoveryCode: { createMany: jest.fn() },
        };
        return operation(tx);
      }),
    } as unknown as PrismaService;
    const config = {
      get: jest.fn((key: string) =>
        key === 'MFA_ENCRYPTION_KEY' ? encryptionKey : undefined,
      ),
    } as unknown as ConfigService;
    const audit = { write: jest.fn() } as unknown as AuditLogService;
    const service = new AdminMfaService(
      prisma,
      config,
      audit,
      new TotpService(),
    );

    const setup = await service.setup(1, 'password');
    const setupData = setup.data as {
      setupId: string;
      manualKey: string;
    };
    admin.pending_totp_secret = 'encrypted';
    admin.pending_totp_setup_id = setupData.setupId;
    admin.pending_totp_expires_at = new Date('2026-11-27T03:10:00.000Z');
    admin.pending_totp_secret = (
      prisma.admin.update as jest.Mock
    ).mock.calls[0][0].data.pending_totp_secret;
    const code = authenticator.generate(setupData.manualKey);
    const enabled = await service.enable(1, setupData.setupId, code);

    expect(enabled.data.enabled).toBe(true);
    expect(enabled.data.recoveryCodes).toHaveLength(10);
    expect(
      (prisma.$transaction as jest.Mock).mock.calls[0][0],
    ).toEqual(expect.any(Function));
    expect(audit.write).toHaveBeenCalledWith(
      expect.objectContaining({ action: '2FA_ENABLED' }),
      expect.anything(),
    );
  });
});
