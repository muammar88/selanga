import {
  previewLegacyAdminNavigationRetirement,
  retireLegacyAdminNavigation,
} from '../../seeds/adminNavigationRetirement';

function txFixture(options: {
  tabs?: Array<{ id: number; path: string }>;
  menus?: Array<{ id: number; name: string; tab: string | null }>;
  submenus?: Array<{
    id: number;
    menu_id: number;
    path: string;
    tab: string | null;
  }>;
}) {
  const tabs = [...(options.tabs ?? [])];
  const menus = [...(options.menus ?? [])];
  const submenus = [...(options.submenus ?? [])];
  const tx = {
    tabAdmin: {
      findMany: jest.fn(async ({ where }: any) =>
        tabs.filter((tab) => !where?.path || tab.path === where.path),
      ),
      delete: jest.fn(async ({ where }: any) => {
        const index = tabs.findIndex((tab) => tab.id === where.id);
        return tabs.splice(index, 1)[0];
      }),
    },
    menuAdmin: {
      findMany: jest.fn(async ({ where }: any) =>
        menus.filter((menu) => !where?.name || menu.name === where.name),
      ),
      update: jest.fn(async ({ where, data }: any) => {
        const item = menus.find((menu) => menu.id === where.id)!;
        Object.assign(item, data);
        return item;
      }),
    },
    subMenuAdmin: {
      findMany: jest.fn(async ({ where }: any = {}) =>
        submenus.filter(
          (submenu) =>
            (!where?.menu_id || submenu.menu_id === where.menu_id) &&
            (!where?.path || submenu.path === where.path),
        ),
      ),
      update: jest.fn(async ({ where, data }: any) => {
        const item = submenus.find((submenu) => submenu.id === where.id)!;
        Object.assign(item, data);
        return item;
      }),
      delete: jest.fn(async ({ where }: any) => {
        const index = submenus.findIndex((item) => item.id === where.id);
        return submenus.splice(index, 1)[0];
      }),
    },
  };
  return { tx, tabs, menus, submenus };
}

describe('admin navigation retirement', () => {
  it('previews without writes and removes only exact legacy references', async () => {
    const { tx, tabs, submenus } = txFixture({
      tabs: [
        { id: 3, path: 'role_permission' },
        { id: 9, path: 'pengguna' },
      ],
      menus: [{ id: 1, name: 'Pengaturan', tab: null }],
      submenus: [
        {
          id: 11,
          menu_id: 1,
          path: 'konfigurasi',
          tab: JSON.stringify([{ id: 3 }]),
        },
        {
          id: 12,
          menu_id: 1,
          path: 'sistem',
          tab: JSON.stringify([{ id: 3 }, { id: 9, order: 2 }]),
        },
      ],
    });

    const preview = await previewLegacyAdminNavigationRetirement(tx as any);

    expect(preview).toMatchObject({
      targetTabId: 3,
      targetSubmenuId: 11,
      rowsToDelete: 2,
    });
    expect(tx.subMenuAdmin.update).not.toHaveBeenCalled();
    expect(tabs).toHaveLength(2);

    await retireLegacyAdminNavigation(tx as any);

    expect(tabs.map((tab) => tab.path)).toEqual(['pengguna']);
    expect(submenus.map((submenu) => submenu.path)).toEqual(['sistem']);
    expect(JSON.parse(submenus[0].tab!)).toEqual([{ id: 9, order: 2 }]);
  });

  it('is a no-op after retirement and rejects an ambiguous target before writes', async () => {
    const clean = txFixture({
      menus: [{ id: 1, name: 'Pengaturan', tab: null }],
    });
    await expect(
      retireLegacyAdminNavigation(clean.tx as any),
    ).resolves.toMatchObject({ targetTabId: null, targetSubmenuId: null });
    expect(clean.tx.subMenuAdmin.update).not.toHaveBeenCalled();

    const ambiguous = txFixture({
      tabs: [
        { id: 3, path: 'role_permission' },
        { id: 4, path: 'role_permission' },
      ],
      menus: [{ id: 1, name: 'Pengaturan', tab: null }],
    });
    await expect(
      retireLegacyAdminNavigation(ambiguous.tx as any),
    ).rejects.toThrow(/ambigu/);
    expect(ambiguous.tx.tabAdmin.delete).not.toHaveBeenCalled();
  });

  it('rejects JSON damage and extra tabs in the target submenu before writes', async () => {
    const malformed = txFixture({
      tabs: [{ id: 3, path: 'role_permission' }],
      menus: [{ id: 1, name: 'Pengaturan', tab: null }],
      submenus: [
        { id: 11, menu_id: 1, path: 'konfigurasi', tab: '{broken' },
      ],
    });
    await expect(
      retireLegacyAdminNavigation(malformed.tx as any),
    ).rejects.toThrow(/rusak/);
    expect(malformed.tx.tabAdmin.delete).not.toHaveBeenCalled();

    const extra = txFixture({
      tabs: [
        { id: 3, path: 'role_permission' },
        { id: 8, path: 'backup_restore' },
      ],
      menus: [{ id: 1, name: 'Pengaturan', tab: null }],
      submenus: [
        {
          id: 11,
          menu_id: 1,
          path: 'konfigurasi',
          tab: JSON.stringify([{ id: 3 }, { id: 8 }]),
        },
      ],
    });
    await expect(
      retireLegacyAdminNavigation(extra.tx as any),
    ).rejects.toThrow(/tambahan/);
    expect(extra.tx.subMenuAdmin.delete).not.toHaveBeenCalled();
  });
});
