import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AdminSystemRole } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';

/**
 * Paths are enabled only after their navigation, API, and UI are implemented.
 * Sistem, user management, and Broadcast intentionally remain administrator-only.
 */
export const DELEGATABLE_ADMIN_TABS = [
  'ringkasan',
  'daftar_sekolah',
  'riwayat_pembayaran_langganan',
  'daftar_broker',
  'riwayat_pembayaran_fee_broker',
  'system_log_sekolah',
  'system_log_administrator',
  'laporan_umum',
] as const;

const DELEGATABLE_TAB_SET = new Set<string>(DELEGATABLE_ADMIN_TABS);
export const ADMIN_ONLY_TAB_PATHS = new Set([
  'pengguna',
  'grup_pengguna',
  'broadcast',
]);

export type EffectiveAdminAccess = {
  id: number;
  systemRole: AdminSystemRole;
  isActive: boolean;
  groupId: number | null;
  allowedTabPaths: string[];
};

@Injectable()
export class AdminAccessPolicyService {
  constructor(private readonly prisma: PrismaService) {}

  async effectiveAccess(adminId: number): Promise<EffectiveAdminAccess> {
    const admin = await this.prisma.admin.findUnique({
      where: { id: adminId },
      select: {
        id: true,
        system_role: true,
        is_active: true,
        group_id: true,
        adminGroup: {
          select: { allowed_tab_paths: true },
        },
      },
    });
    if (!admin || !admin.is_active) {
      throw new UnauthorizedException('Sesi administrator tidak aktif');
    }

    const allowedTabPaths =
      admin.system_role === AdminSystemRole.ADMINISTRATOR
        ? (
            await this.prisma.tabAdmin.findMany({
              where: { path: { not: null } },
              select: { path: true },
            })
          ).flatMap((row) => (row.path ? [row.path] : []))
        : this.sanitizeStoredPaths(admin.adminGroup?.allowed_tab_paths ?? []);

    return {
      id: admin.id,
      systemRole: admin.system_role,
      isActive: admin.is_active,
      groupId: admin.group_id,
      allowedTabPaths,
    };
  }

  async assertAllowed(
    adminId: number,
    mode: 'ADMINISTRATOR' | 'SESSION' | 'TAB',
    requiredTabs: string[] = [],
  ): Promise<EffectiveAdminAccess> {
    const access = await this.effectiveAccess(adminId);
    if (mode === 'SESSION') return access;
    if (access.systemRole === AdminSystemRole.ADMINISTRATOR) return access;
    if (mode !== 'TAB' || requiredTabs.length === 0) {
      throw new ForbiddenException('Akses khusus administrator diperlukan');
    }
    if (!requiredTabs.some((path) => access.allowedTabPaths.includes(path))) {
      throw new ForbiddenException('Grup pengguna tidak memiliki akses fitur ini');
    }
    return access;
  }

  sanitizeGrantPaths(paths: string[]): string[] {
    const normalized = [...new Set(paths.map((path) => path.trim()))];
    if (
      normalized.some(
        (path) =>
          !path ||
          ADMIN_ONLY_TAB_PATHS.has(path) ||
          !DELEGATABLE_TAB_SET.has(path),
      )
    ) {
      throw new BadRequestException(
        'Hak akses memuat tab yang tidak boleh didelegasikan',
      );
    }
    return normalized.sort((left, right) => left.localeCompare(right));
  }

  isDelegatable(path: string | null | undefined): path is string {
    return Boolean(
      path && !ADMIN_ONLY_TAB_PATHS.has(path) && DELEGATABLE_TAB_SET.has(path),
    );
  }

  private sanitizeStoredPaths(paths: string[]): string[] {
    return [...new Set(paths)]
      .filter((path) => this.isDelegatable(path))
      .sort((left, right) => left.localeCompare(right));
  }
}
