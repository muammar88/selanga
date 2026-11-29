import { Prisma } from '@prisma/client';
import { indexUniqueReferences, requireReference } from './seedReference';
import { retireLegacyAdminNavigation } from './adminNavigationRetirement';

export default async function subMenuAdminSeed(
  prisma: Prisma.TransactionClient,
) {
  const seedName = 'subMenuAdmin.seed.ts';
  const menus = await prisma.menuAdmin.findMany({
    select: { id: true, name: true },
  });

  const tabs = await prisma.tabAdmin.findMany({
    select: { id: true, path: true },
  });

  const subMenusData = [
    {
      menu_name: 'Manajemen Sekolah',
      name: 'Sekolah',
      path: 'sekolah',
      icon: 'building',
      tab_paths: ['daftar_sekolah'],
    },
    {
      menu_name: 'Manajemen Keuangan',
      name: 'Pembayaran',
      path: 'pembayaran',
      icon: 'money-bill',
      tab_paths: [
        'riwayat_pembayaran_langganan',
        'daftar_broker',
        'riwayat_pembayaran_fee_broker',
      ],
    },
    {
      menu_name: 'Pengaturan',
      name: 'Sistem',
      path: 'sistem',
      icon: 'computer',
      tab_paths: ['grup_pengguna', 'pengguna'],
    },
    {
      menu_name: 'Pengaturan',
      name: 'Informasi',
      path: 'informasi',
      icon: 'info-circle',
      tab_paths: ['broadcast'],
    },
    {
      menu_name: 'Pengaturan',
      name: 'System Log',
      path: 'system_log',
      icon: 'logs',
      tab_paths: ['system_log_sekolah', 'system_log_administrator'],
    },
  ];

  const requiredTabPaths = new Set(
    subMenusData.flatMap((submenu) => submenu.tab_paths),
  );
  const requiredMenuNames = new Set(
    subMenusData.map((submenu) => submenu.menu_name),
  );
  const tabsByPath = indexUniqueReferences(
    tabs,
    (tab) =>
      tab.path && requiredTabPaths.has(tab.path) ? tab.path : undefined,
    seedName,
    'path tab admin',
  );
  const menusByName = indexUniqueReferences(
    menus,
    (menu) =>
      menu.name && requiredMenuNames.has(menu.name) ? menu.name : undefined,
    seedName,
    'nama menu induk admin',
  );

  const resolvedSubMenus = subMenusData.map((submenu) => {
    const menu = requireReference(
      menusByName,
      submenu.menu_name,
      seedName,
      'menu induk admin',
      'menuAdminSeed',
    );
    const tab = JSON.stringify(
      submenu.tab_paths.map((path) => ({
        id: requireReference(
          tabsByPath,
          path,
          seedName,
          'tab admin',
          'tabAdminSeed',
        ).id,
      })),
    );

    return {
      menu_id: menu.id,
      name: submenu.name,
      path: submenu.path,
      icon: submenu.icon,
      tab,
    };
  });

  const requiredSubmenuIdentities = new Set(
    resolvedSubMenus.map((submenu) => `${submenu.menu_id}:${submenu.name}`),
  );
  const existingSubMenus = await prisma.subMenuAdmin.findMany({
    select: { id: true, menu_id: true, name: true },
  });
  const existingSubMenusByIdentity = indexUniqueReferences(
    existingSubMenus,
    (submenu) =>
      submenu.name &&
      requiredSubmenuIdentities.has(`${submenu.menu_id}:${submenu.name}`)
        ? `${submenu.menu_id}:${submenu.name}`
        : undefined,
    seedName,
    'identitas submenu admin (menu_id dan nama)',
  );

  for (const submenu of resolvedSubMenus) {
    const identity = `${submenu.menu_id}:${submenu.name}`;
    const existing = existingSubMenusByIdentity.get(identity);

    if (!existing) {
      await prisma.subMenuAdmin.create({
        data: {
          ...submenu,
          created_at: new Date(),
          updated_at: new Date(),
        },
      });
    } else {
      await prisma.subMenuAdmin.update({
        where: { id: existing.id },
        data: {
          ...submenu,
          updated_at: new Date(),
        },
      });
    }
  }
  await retireLegacyAdminNavigation(prisma);
}
