import { ConflictException } from '@nestjs/common';
import { AuditLogService } from 'src/common/audit/audit-log.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { AdminAccessPolicyService } from '../common/admin-access-policy.service';
import { AdminNavigationService } from '../common/admin-navigation.service';
import { UserGroupsService } from './user-groups.service';

describe('UserGroupsService', () => {
  const actor = { id: 1, username: 'admin', fullname: 'Admin' };
  const policy = {
    sanitizeGrantPaths: jest.fn((paths: string[]) => [...new Set(paths)]),
  } as unknown as AdminAccessPolicyService;
  const navigation = {
    accessCatalog: jest.fn().mockResolvedValue({
      data: [
        {
          id: 1,
          name: 'Pengaturan',
          tabs: [],
          submenus: [
            {
              id: 2,
              name: 'System Log',
              tabs: [{ id: 3, name: 'Log', path: 'system_log_sekolah' }],
            },
          ],
        },
      ],
    }),
  } as unknown as AdminNavigationService;

  it('does not delete a group that is still referenced by any admin', async () => {
    const tx = {
      adminGroup: {
        findUnique: jest.fn().mockResolvedValue({
          id: 4,
          _count: { admins: 1 },
        }),
        delete: jest.fn(),
      },
    };
    const prisma = {
      $transaction: jest.fn(async (callback: any) => callback(tx)),
    } as unknown as PrismaService;
    const service = new UserGroupsService(
      prisma,
      { write: jest.fn() } as unknown as AuditLogService,
      policy,
      navigation,
    );

    await expect(service.remove(4, actor)).rejects.toThrow(ConflictException);
    expect(tx.adminGroup.delete).not.toHaveBeenCalled();
  });

  it('normalizes names and stores only validated leaf tab paths', async () => {
    const tx = {
      adminGroup: {
        create: jest.fn(async ({ data }: any) => ({
          id: 5,
          ...data,
          created_at: new Date('2026-11-29T00:00:00Z'),
          updated_at: new Date('2026-11-29T00:00:00Z'),
          _count: { admins: 0 },
        })),
      },
    };
    const prisma = {
      $transaction: jest.fn(async (callback: any) => callback(tx)),
    } as unknown as PrismaService;
    const service = new UserGroupsService(
      prisma,
      { write: jest.fn() } as unknown as AuditLogService,
      policy,
      navigation,
    );

    const result = await service.create(
      {
        name: '  Operator  ',
        allowedTabPaths: ['system_log_sekolah', 'system_log_sekolah'],
      },
      actor,
    );

    expect(result.data.name).toBe('Operator');
    expect(tx.adminGroup.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          normalized_name: 'operator',
          allowed_tab_paths: ['system_log_sekolah'],
        }),
      }),
    );
  });
});
