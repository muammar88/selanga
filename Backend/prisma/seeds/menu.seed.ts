import { PrismaClient } from '@prisma/client';

export default async function menuSeed(prisma: PrismaClient) {
  // Ambil semua tab dari TabAdmin
  const tabs = await prisma.tab.findMany({
    select: { id: true },
  });

  if (tabs.length === 0) return;

  await prisma.menu.createMany({
    data: [
      {
        name: 'Dashboard',
        icon: 'chart-pie',
        path: 'dashboard',
        tab: JSON.stringify([{ id: tabs[0].id }, { id: tabs[37].id }]),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Absensi',
        icon: 'calendar-check',
        path: 'absensi',
        tab: '',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Pegawai',
        icon: 'people-group',
        path: 'pegawai',
        tab: '',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Siswa',
        icon: 'graduation-cap',
        path: 'siswa',
        tab: '',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Publik',
        icon: 'bullhorn',
        path: 'publik',
        tab: '',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Laporan',
        icon: 'chart-area',
        path: 'laporan',
        tab: '',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Pengaturan',
        icon: 'cogs',
        path: 'pengaturan',
        tab: '',
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
    skipDuplicates: true,
  });
}
