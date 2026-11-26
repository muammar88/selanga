import { Prisma, PrismaClient } from '@prisma/client';
import menuAdminSeed from '../seeds/menuAdmin.seed';
import menuSeed from '../seeds/menu.seed';
import subMenuAdminSeed from '../seeds/subMenuAdmin.seed';
import subMenuSeed from '../seeds/subMenu.seed';
import { seedTabAdminNavigation } from '../seeds/tabAdmin.seed';
import { seedTabNavigation } from '../seeds/tab.seed';

type RuntimeModel = {
  name: string;
  fields: ReadonlyArray<{ name: string }>;
};

const NAVIGATION_RUNTIME_CONTRACT = [
  {
    name: 'Tab',
    fields: ['id', 'name', 'icon', 'path', 'desc', 'created_at', 'updated_at'],
  },
  {
    name: 'TabAdmin',
    fields: ['id', 'name', 'icon', 'path', 'desc', 'created_at', 'updated_at'],
  },
  {
    name: 'Menu',
    fields: ['id', 'name', 'path', 'icon', 'tab', 'created_at', 'updated_at'],
  },
  {
    name: 'MenuAdmin',
    fields: ['id', 'name', 'path', 'icon', 'tab', 'created_at', 'updated_at'],
  },
  {
    name: 'Submenu',
    fields: [
      'id',
      'menu_id',
      'name',
      'path',
      'icon',
      'tab',
      'created_at',
      'updated_at',
    ],
  },
  {
    name: 'SubMenuAdmin',
    fields: [
      'id',
      'menu_id',
      'name',
      'path',
      'icon',
      'tab',
      'created_at',
      'updated_at',
    ],
  },
  { name: 'GroupSekolah', fields: ['id', 'access'] },
  { name: 'UserSekolah', fields: ['id', 'access'] },
] as const;

const NAVIGATION_DELEGATES = [
  'tab',
  'tabAdmin',
  'menu',
  'menuAdmin',
  'submenu',
  'subMenuAdmin',
  'groupSekolah',
  'userSekolah',
] as const;

const NAVIGATION_TRANSACTION_OPTIONS = {
  isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
  maxWait: 10_000,
  timeout: 60_000,
} as const;

export function assertNavigationReleaseSha(releaseSha: string): void {
  if (!/^[0-9a-f]{40}$/.test(releaseSha)) {
    throw new Error(
      'NAVIGATION_RELEASE_SHA wajib berupa commit SHA 40 karakter huruf kecil.',
    );
  }
}

export function assertNavigationRuntimeCompatibility(
  prisma: PrismaClient,
  models: ReadonlyArray<RuntimeModel> = Prisma.dmmf.datamodel.models,
): void {
  const modelsByName = new Map(models.map((model) => [model.name, model]));

  for (const required of NAVIGATION_RUNTIME_CONTRACT) {
    const model = modelsByName.get(required.name);
    if (!model) {
      throw new Error(
        `Prisma Client runtime tidak memiliki model ${required.name}; navigasi rilis tidak kompatibel.`,
      );
    }

    const fields = new Set(model.fields.map((field) => field.name));
    const missingFields = required.fields.filter((field) => !fields.has(field));
    if (missingFields.length > 0) {
      throw new Error(
        `Prisma Client runtime ${required.name} tidak memiliki field ${missingFields.join(', ')}; navigasi rilis tidak kompatibel.`,
      );
    }
  }

  const delegates = prisma as unknown as Record<
    string,
    { findMany?: unknown; update?: unknown } | undefined
  >;
  for (const delegateName of NAVIGATION_DELEGATES) {
    const delegate = delegates[delegateName];
    if (
      !delegate ||
      typeof delegate.findMany !== 'function' ||
      typeof delegate.update !== 'function'
    ) {
      throw new Error(
        `Prisma Client runtime tidak menyediakan delegate ${delegateName}; navigasi rilis tidak kompatibel.`,
      );
    }
  }
}

async function assertDatabaseSchemaCompatibility(
  tx: Prisma.TransactionClient,
): Promise<void> {
  await tx.tab.findMany({
    take: 1,
    select: {
      id: true,
      name: true,
      icon: true,
      path: true,
      desc: true,
      created_at: true,
      updated_at: true,
    },
  });
  await tx.tabAdmin.findMany({
    take: 1,
    select: {
      id: true,
      name: true,
      icon: true,
      path: true,
      desc: true,
      created_at: true,
      updated_at: true,
    },
  });
  await tx.menu.findMany({
    take: 1,
    select: {
      id: true,
      name: true,
      path: true,
      icon: true,
      tab: true,
      created_at: true,
      updated_at: true,
    },
  });
  await tx.menuAdmin.findMany({
    take: 1,
    select: {
      id: true,
      name: true,
      path: true,
      icon: true,
      tab: true,
      created_at: true,
      updated_at: true,
    },
  });
  await tx.submenu.findMany({
    take: 1,
    select: {
      id: true,
      menu_id: true,
      name: true,
      path: true,
      icon: true,
      tab: true,
      created_at: true,
      updated_at: true,
    },
  });
  await tx.subMenuAdmin.findMany({
    take: 1,
    select: {
      id: true,
      menu_id: true,
      name: true,
      path: true,
      icon: true,
      tab: true,
      created_at: true,
      updated_at: true,
    },
  });
  await tx.groupSekolah.findMany({
    take: 1,
    select: { id: true, access: true },
  });
  await tx.userSekolah.findMany({
    take: 1,
    select: { id: true, access: true },
  });
}

async function normalizeAcademicSubmenu(
  tx: Prisma.TransactionClient,
): Promise<void> {
  const academic = await tx.submenu.findMany({
    where: { path: { in: ['daftar_mata_pelajaran', 'akademik'] } },
  });
  if (academic.length > 1) throw new Error('Ambiguous academic submenu');
  if (academic.length === 1) {
    await tx.submenu.update({
      where: { id: academic[0].id },
      data: { name: 'Akademik', path: 'akademik', icon: 'books' },
    });
  }
}

async function preserveEquivalentAttendanceAccess(
  tx: Prisma.TransactionClient,
): Promise<void> {
  const attendanceSubmenus = await tx.submenu.findMany({
    where: {
      path: { in: ['absensi_siswa', 'absensi_mata_pelajaran'] },
    },
    select: { id: true, path: true },
  });
  const attendanceTabs = await tx.tab.findMany({
    where: {
      path: {
        in: ['riwayat_absensi_siswa', 'riwayat_absensi_mata_pelajaran'],
      },
    },
    select: { id: true, path: true },
  });
  const oldSubmenuId = attendanceSubmenus.find(
    (item) => item.path === 'absensi_siswa',
  )?.id;
  const newSubmenuId = attendanceSubmenus.find(
    (item) => item.path === 'absensi_mata_pelajaran',
  )?.id;
  const oldTabId = attendanceTabs.find(
    (item) => item.path === 'riwayat_absensi_siswa',
  )?.id;
  const newTabId = attendanceTabs.find(
    (item) => item.path === 'riwayat_absensi_mata_pelajaran',
  )?.id;

  if (!oldSubmenuId || !newSubmenuId || !oldTabId || !newTabId) return;

  const grants = [
    { model: tx.groupSekolah, rows: await tx.groupSekolah.findMany() },
    { model: tx.userSekolah, rows: await tx.userSekolah.findMany() },
  ];
  for (const { model, rows } of grants) {
    for (const row of rows) {
      const access = row.access as {
        submenus?: unknown;
        tabs?: unknown;
      } | null;
      if (!access) continue;
      const submenus = Array.isArray(access.submenus)
        ? access.submenus.map(Number).filter(Number.isFinite)
        : [];
      const tabs = Array.isArray(access.tabs)
        ? access.tabs.map(Number).filter(Number.isFinite)
        : [];
      if (!submenus.includes(oldSubmenuId) || !tabs.includes(oldTabId)) {
        continue;
      }
      const nextAccess = {
        ...access,
        submenus: submenus.includes(newSubmenuId)
          ? submenus
          : [...submenus, newSubmenuId],
        tabs: tabs.includes(newTabId) ? tabs : [...tabs, newTabId],
      };
      await (model as { update: (args: unknown) => Promise<unknown> }).update({
        where: { id: row.id },
        data: { access: nextAccess },
      });
    }
  }
}

async function preserveEquivalentStudentCardAccess(
  tx: Prisma.TransactionClient,
): Promise<void> {
  const tabs = await tx.tab.findMany({
    where: {
      path: {
        in: [
          'daftar_siswa',
          'pengaturan_kartu_siswa',
          'cetak_kartu_siswa',
        ],
      },
    },
    select: { id: true, path: true },
  });
  const tabIdByPath = new Map<string, number>();
  for (const tab of tabs) {
    if (!tab.path) continue;
    const existingId = tabIdByPath.get(tab.path);
    if (existingId !== undefined && existingId !== tab.id) {
      throw new Error(`Path tab siswa "${tab.path}" ambigu`);
    }
    tabIdByPath.set(tab.path, tab.id);
  }

  const studentListId = tabIdByPath.get('daftar_siswa');
  const cardSettingsId = tabIdByPath.get('pengaturan_kartu_siswa');
  const cardPrintId = tabIdByPath.get('cetak_kartu_siswa');
  if (
    studentListId === undefined ||
    cardSettingsId === undefined ||
    cardPrintId === undefined
  ) {
    return;
  }

  const grants = [
    { model: tx.groupSekolah, rows: await tx.groupSekolah.findMany() },
    { model: tx.userSekolah, rows: await tx.userSekolah.findMany() },
  ];
  for (const { model, rows } of grants) {
    for (const row of rows) {
      const access = row.access as {
        tabs?: unknown;
      } | null;
      if (!access) continue;
      const grantedTabs = Array.isArray(access.tabs)
        ? access.tabs.map(Number).filter(Number.isFinite)
        : [];
      if (!grantedTabs.includes(studentListId)) continue;

      const nextTabs = [...grantedTabs];
      if (!nextTabs.includes(cardSettingsId)) nextTabs.push(cardSettingsId);
      if (!nextTabs.includes(cardPrintId)) nextTabs.push(cardPrintId);
      if (
        nextTabs.length === grantedTabs.length &&
        nextTabs.every((tabId, index) => tabId === grantedTabs[index])
      ) {
        continue;
      }

      await (model as { update: (args: unknown) => Promise<unknown> }).update({
        where: { id: row.id },
        data: { access: { ...access, tabs: nextTabs } },
      });
    }
  }
}

export async function synchronizeProductionNavigation(
  prisma: PrismaClient,
  releaseSha: string,
): Promise<void> {
  assertNavigationReleaseSha(releaseSha);
  assertNavigationRuntimeCompatibility(prisma);
  console.log(
    `Navigation synchronization started release=${releaseSha} source=release-package`,
  );

  await prisma.$transaction(async (tx) => {
    await assertDatabaseSchemaCompatibility(tx);
    const createdTabPaths = await seedTabNavigation(tx);
    await seedTabAdminNavigation(tx);
    await menuSeed(tx);
    await menuAdminSeed(tx);
    await normalizeAcademicSubmenu(tx);
    await subMenuSeed(tx);
    await subMenuAdminSeed(tx);
    await preserveEquivalentAttendanceAccess(tx);
    if (createdTabPaths.includes('cetak_kartu_siswa')) {
      await preserveEquivalentStudentCardAccess(tx);
    }
  }, NAVIGATION_TRANSACTION_OPTIONS);

  console.log(
    `Navigation synchronization succeeded release=${releaseSha} transaction=committed`,
  );
}

export function sanitizeNavigationError(error: unknown): string {
  const message =
    error instanceof Error ? error.message : 'Unknown navigation error';
  return message
    .replace(/postgres(?:ql)?:\/\/[^\s]+/gi, 'postgresql://[REDACTED]')
    .replace(/\s+/g, ' ')
    .trim();
}

export async function runNavigationCli(
  prisma: PrismaClient,
  releaseSha: string,
  logger: Pick<Console, 'error'> = console,
): Promise<number> {
  const safeReleaseSha = /^[0-9a-f]{40}$/.test(releaseSha)
    ? releaseSha
    : '[invalid]';

  try {
    await synchronizeProductionNavigation(prisma, releaseSha);
    return 0;
  } catch (error: unknown) {
    logger.error(
      `Navigation synchronization failed release=${safeReleaseSha}; no navigation changes were committed.`,
    );
    logger.error(sanitizeNavigationError(error));
    return 1;
  } finally {
    await prisma.$disconnect();
  }
}

async function main(): Promise<void> {
  const releaseSha = process.env.NAVIGATION_RELEASE_SHA?.trim() ?? '';
  process.exitCode = await runNavigationCli(new PrismaClient(), releaseSha);
}

if (require.main === module) {
  void main();
}
