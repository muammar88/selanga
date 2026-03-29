import { PrismaClient } from '@prisma/client';

export default async function menuSeed(prisma: PrismaClient) {
  // Ambil semua tab dari TabAdmin
  const tabs = await prisma.tabAdmin.findMany({
    select: { id: true },
  });

  if (tabs.length === 0) return;

  await prisma.menu.createMany({
    data: [
      {
        name: 'Dashboard',
        icon: 'dashboard',
        path: 'dashboard',
        tab: JSON.stringify([{ id: tabs[0].id }]),
        created_at: new Date(),
        updated_at: new Date(),
      },
      // {
      //   name: 'Manajemen Sekolah',
      //   icon: 'building-columns',
      //   path: '#',
      //   tab: '',
      //   created_at: new Date(),
      //   updated_at: new Date(),
      // },
      // {
      //   name: 'Manajemen Keuangan',
      //   icon: 'money-bill-wave',
      //   path: '#',
      //   tab: '',
      //   created_at: new Date(),
      //   updated_at: new Date(),
      // },
      // {
      //   name: 'Pengaturan',
      //   icon: 'cogs',
      //   path: '#',
      //   tab: '',
      //   created_at: new Date(),
      //   updated_at: new Date(),
      // },
    ],
    skipDuplicates: true,
  });
}
