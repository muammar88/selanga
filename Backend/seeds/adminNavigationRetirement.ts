import { Prisma } from '@prisma/client';

type TabReference = { id: number } & Record<string, unknown>;

export type NavigationRetirementPreview = {
  targetTabId: number | null;
  targetSubmenuId: number | null;
  referencesToRemove: number;
  rowsToDelete: number;
};

export async function previewLegacyAdminNavigationRetirement(
  prisma: Prisma.TransactionClient,
): Promise<NavigationRetirementPreview> {
  const state = await loadState(prisma);
  const updates = [...state.submenuUpdates, ...state.menuUpdates];
  return {
    targetTabId: state.roleTab?.id ?? null,
    targetSubmenuId: state.configurationSubmenu?.id ?? null,
    referencesToRemove:
      updates.reduce(
        (total, update) => total + update.ids.filter((id) => id === state.roleTab?.id).length,
        0,
      ),
    rowsToDelete:
      Number(Boolean(state.configurationSubmenu)) + Number(Boolean(state.roleTab)),
  };
}

export async function retireLegacyAdminNavigation(
  tx: Prisma.TransactionClient,
): Promise<NavigationRetirementPreview> {
  const state = await loadState(tx);
  const updates = [...state.submenuUpdates, ...state.menuUpdates];
  for (const update of state.submenuUpdates) {
    await tx.subMenuAdmin.update({
      where: { id: update.id },
      data: {
        tab: update.next,
        updated_at: new Date(),
      },
    });
  }
  for (const update of state.menuUpdates) {
    await tx.menuAdmin.update({
      where: { id: update.id },
      data: {
        tab: update.next,
        updated_at: new Date(),
      },
    });
  }
  if (state.configurationSubmenu) {
    await tx.subMenuAdmin.delete({
      where: { id: state.configurationSubmenu.id },
    });
  }
  if (state.roleTab) {
    await tx.tabAdmin.delete({ where: { id: state.roleTab.id } });
  }
  return {
    targetTabId: state.roleTab?.id ?? null,
    targetSubmenuId: state.configurationSubmenu?.id ?? null,
    referencesToRemove: updates.reduce(
      (total, update) => total + update.ids.filter((id) => id === state.roleTab?.id).length,
      0,
    ),
    rowsToDelete:
      Number(Boolean(state.configurationSubmenu)) + Number(Boolean(state.roleTab)),
  };
}

async function loadState(
  tx: Prisma.TransactionClient,
) {
  const roleTabs = await tx.tabAdmin.findMany({
    where: { path: 'role_permission' },
  });
  if (roleTabs.length > 1) {
    throw new Error('Duplikasi tab path role_permission membuat retirement ambigu');
  }
  const roleTab = roleTabs[0] ?? null;

  const menus = await tx.menuAdmin.findMany({
    where: { name: 'Pengaturan' },
  });
  if (menus.length > 1) {
    throw new Error('Duplikasi menu induk Pengaturan membuat retirement ambigu');
  }
  const settings = menus[0] ?? null;
  const configSubmenus = settings
    ? await tx.subMenuAdmin.findMany({
        where: {
          menu_id: settings.id,
          path: 'konfigurasi',
        },
      })
    : [];
  if (configSubmenus.length > 1) {
    throw new Error(
      'Duplikasi submenu Konfigurasi pada Pengaturan membuat retirement ambigu',
    );
  }
  const configurationSubmenu = configSubmenus[0] ?? null;
  const configIds = configurationSubmenu
    ? parseReferences(configurationSubmenu.tab)
    : [];
  if (
    configurationSubmenu &&
    configIds.some((reference) => reference.id !== roleTab?.id)
  ) {
    throw new Error(
      'Submenu Konfigurasi memuat tab tambahan; retirement dihentikan sebelum menulis',
    );
  }

  const allSubmenus = await tx.subMenuAdmin.findMany({
    select: { id: true, tab: true },
  });
  const submenuUpdates: Array<{
    id: number;
    ids: number[];
    next: string | null;
  }> = [];
  const menuUpdates: Array<{
    id: number;
    ids: number[];
    next: string | null;
  }> = [];
  if (roleTab) {
    for (const submenu of allSubmenus) {
      const references = parseReferences(submenu.tab);
      const ids = references.map((reference) => reference.id);
      if (!ids.includes(roleTab.id)) continue;
      const nextReferences = references.filter(
        (reference) => reference.id !== roleTab.id,
      );
      submenuUpdates.push({
        id: submenu.id,
        ids,
        next: JSON.stringify(nextReferences),
      });
    }
    const menuRows = await tx.menuAdmin.findMany({
      select: { id: true, tab: true },
    });
    for (const menu of menuRows) {
      const references = parseReferences(menu.tab);
      const ids = references.map((reference) => reference.id);
      if (!ids.includes(roleTab.id)) continue;
      const nextReferences = references.filter(
        (reference) => reference.id !== roleTab.id,
      );
      menuUpdates.push({
        id: menu.id,
        ids,
        next: JSON.stringify(nextReferences),
      });
    }
  }
  return { roleTab, configurationSubmenu, submenuUpdates, menuUpdates };
}

function parseReferences(value: string | null): TabReference[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) throw new Error('not-array');
    return parsed.map((entry) => {
      if (
        !entry ||
        typeof entry !== 'object' ||
        !Number.isSafeInteger((entry as { id?: unknown }).id)
      ) {
        throw new Error('invalid-reference');
      }
      return entry as TabReference;
    });
  } catch {
    throw new Error('JSON referensi navigasi administrator rusak');
  }
}
