import { ForbiddenException } from '@nestjs/common';
import { AdminSystemRole } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { AdminAccessPolicyService } from './admin-access-policy.service';

function serviceFor(admin: Record<string, unknown>) {
  const prisma = {
    admin: {
      findUnique: jest.fn().mockResolvedValue(admin),
    },
    tabAdmin: {
      findMany: jest.fn().mockResolvedValue([
        { path: 'ringkasan' },
        { path: 'pengguna' },
        { path: 'broadcast' },
        { path: 'daftar_sekolah' },
      ]),
    },
  } as unknown as PrismaService;
  return new AdminAccessPolicyService(prisma);
}

describe('AdminAccessPolicyService', () => {
  it('preserves every existing navigation path for ADMINISTRATOR', async () => {
    const service = serviceFor({
      id: 1,
      system_role: AdminSystemRole.ADMINISTRATOR,
      is_active: true,
      group_id: null,
      adminGroup: null,
    });

    const access = await service.effectiveAccess(1);

    expect(access.allowedTabPaths).toEqual(
      expect.arrayContaining(['ringkasan', 'pengguna', 'broadcast']),
    );
  });

  it('never opens Sistem or Broadcast through a group grant', async () => {
    const service = serviceFor({
      id: 2,
      system_role: AdminSystemRole.GROUP_USER,
      is_active: true,
      group_id: 7,
      adminGroup: {
        allowed_tab_paths: [
          'daftar_sekolah',
          'pengguna',
          'broadcast',
          'unknown',
          'daftar_sekolah',
        ],
      },
    });

    const access = await service.effectiveAccess(2);

    expect(access.allowedTabPaths).toEqual(['daftar_sekolah']);
    await expect(service.assertAllowed(2, 'TAB', ['broadcast'])).rejects.toThrow(
      ForbiddenException,
    );
    await expect(
      service.assertAllowed(2, 'TAB', ['daftar_sekolah']),
    ).resolves.toMatchObject({ id: 2 });
  });

  it('rejects invalid grant paths instead of creating a wildcard', () => {
    const service = serviceFor({
      id: 1,
      system_role: AdminSystemRole.ADMINISTRATOR,
      is_active: true,
      group_id: null,
      adminGroup: null,
    });

    expect(() => service.sanitizeGrantPaths(['*'])).toThrow();
  });

  it('does not convert subscription-payment access into fee payout access', async () => {
    const service = serviceFor({
      id: 3,
      system_role: AdminSystemRole.GROUP_USER,
      is_active: true,
      group_id: 8,
      adminGroup: {
        allowed_tab_paths: ['riwayat_pembayaran_langganan'],
      },
    });

    await expect(
      service.assertAllowed(3, 'TAB', ['riwayat_pembayaran_fee_broker']),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      service.assertAllowed(3, 'TAB', ['riwayat_pembayaran_langganan']),
    ).resolves.toMatchObject({ id: 3 });
  });
});
