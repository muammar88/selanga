import { PrismaClient } from '@prisma/client';

export default async function menuSeed(prisma: PrismaClient) {
  // Ambil semua tab dari TabAdmin
  const tabs = await prisma.tab.findMany({
    select: { id: true },
  });

  if (tabs.length === 0) return;

  const menusData = [
    {
      name: 'Dashboard',
      icon: 'chart-pie',
      path: 'dashboard',
      tab: JSON.stringify([{ id: tabs[0].id }, { id: tabs[37].id }]),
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

  for (const menu of menusData) {
    const existing = await prisma.menu.findFirst({
      where: { name: menu.name },
    });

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
