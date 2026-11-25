import { Prisma } from '@prisma/client';
import { indexUniqueReferences, requireReference } from './seedReference';

export default async function menuSeed(prisma: Prisma.TransactionClient) {
  const seedName = 'menuAdmin.seed.ts';
  const tabPaths = ['ringkasan', 'statistik_sekolah'] as const;
  const requiredTabPaths = new Set<string>(tabPaths);

  const tabs = await prisma.tabAdmin.findMany({
    select: { id: true, path: true },
  });

  const tabsByPath = indexUniqueReferences(
    tabs,
    (tab) =>
      tab.path && requiredTabPaths.has(tab.path) ? tab.path : undefined,
    seedName,
    'path tab admin',
  );

  const menusData = [
    {
      name: 'Dashboard',
      icon: 'chart-pie',
      path: 'dashboard',
      tab: JSON.stringify(
        tabPaths.map((path) => ({
          id: requireReference(
            tabsByPath,
            path,
            seedName,
            'tab admin',
            'tabAdminSeed',
          ).id,
        })),
      ),
    },
    {
      name: 'Manajemen Sekolah',
      icon: 'building-columns',
      path: '#',
      tab: '',
    },
    {
      name: 'Manajemen Keuangan',
      icon: 'money-bill-wave',
      path: '#',
      tab: '',
    },
    {
      name: 'Pengaturan',
      icon: 'cogs',
      path: '#',
      tab: '',
    },
  ];

  const requiredMenuNames = new Set(menusData.map((menu) => menu.name));
  const existingMenus = await prisma.menuAdmin.findMany({
    select: { id: true, name: true },
  });
  const existingMenusByName = indexUniqueReferences(
    existingMenus,
    (menu) =>
      menu.name && requiredMenuNames.has(menu.name) ? menu.name : undefined,
    seedName,
    'nama menu admin',
  );

  for (const menu of menusData) {
    const existing = existingMenusByName.get(menu.name);
    if (!existing) {
      await prisma.menuAdmin.create({
        data: {
          ...menu,
          created_at: new Date(),
          updated_at: new Date(),
        },
      });
    } else {
      await prisma.menuAdmin.update({
        where: { id: existing.id },
        data: {
          ...menu,
          updated_at: new Date(),
        },
      });
    }
  }
}
