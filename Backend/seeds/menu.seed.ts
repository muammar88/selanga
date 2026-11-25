import { Prisma } from '@prisma/client';
import { indexUniqueReferences, requireReference } from './seedReference';

export default async function menuSeed(prisma: Prisma.TransactionClient) {
  const seedName = 'menu.seed.ts';
  const tabPaths = ['ringkasan', 'pembayaran_spp'] as const;
  const requiredTabPaths = new Set<string>(tabPaths);

  const tabs = await prisma.tab.findMany({
    select: { id: true, path: true },
  });

  const tabsByPath = indexUniqueReferences(
    tabs,
    (tab) =>
      tab.path && requiredTabPaths.has(tab.path) ? tab.path : undefined,
    seedName,
    'path tab sekolah',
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
            'tab sekolah',
            'tabSeed',
          ).id,
        })),
      ),
    },
    {
      name: 'Absensi',
      icon: 'calendar-check',
      path: 'absensi',
      tab: '',
    },
    {
      name: 'Pegawai',
      icon: 'users-group',
      path: 'pegawai',
      tab: '',
    },
    {
      name: 'Siswa',
      icon: 'school',
      path: 'siswa',
      tab: '',
    },
    {
      name: 'Publik',
      icon: 'speakerphone',
      path: 'publik',
      tab: '',
    },
    {
      name: 'Laporan',
      icon: 'chart-area',
      path: 'laporan',
      tab: '',
    },
    {
      name: 'Pengaturan',
      icon: 'settings',
      path: 'pengaturan',
      tab: '',
    },
  ];

  const requiredMenuNames = new Set(menusData.map((menu) => menu.name));
  const existingMenus = await prisma.menu.findMany({
    select: { id: true, name: true },
  });
  const existingMenusByName = indexUniqueReferences(
    existingMenus,
    (menu) =>
      menu.name && requiredMenuNames.has(menu.name) ? menu.name : undefined,
    seedName,
    'nama menu',
  );

  for (const menu of menusData) {
    const existing = existingMenusByName.get(menu.name);
    if (!existing) {
      await prisma.menu.create({
        data: {
          ...menu,
          created_at: new Date(),
          updated_at: new Date(),
        },
      });
    } else {
      await prisma.menu.update({
        where: { id: existing.id },
        data: {
          ...menu,
          updated_at: new Date(),
        },
      });
    }
  }
}
