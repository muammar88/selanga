import { PrismaClient } from '@prisma/client';

export default async function subMenuAdminSeed(prisma: PrismaClient) {
  // Ambil semua tab dari TabAdmin
  const menus = await prisma.menuAdmin.findMany({
    select: { id: true },
  });

  // Ambil semua tab dari TabAdmin
  const tabs = await prisma.tabAdmin.findMany({
    select: { id: true },
  });

  if (tabs.length === 0) return;

  // Pembayaran
  await prisma.subMenuAdmin.createMany({
    data: [
      {
        menu_id: menus[1].id,
        name: 'Sekolah',
        path: 'sekolah',
        icon: 'building',
        tab: JSON.stringify([{ id: tabs[2].id }]),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        menu_id: menus[2].id,
        name: 'Pembayaran',
        path: 'pembayaran',
        icon: 'money-bill',
        tab: JSON.stringify([{ id: tabs[3].id }, { id: tabs[7].id }]),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        menu_id: menus[3].id,
        name: 'Sistem',
        path: 'sistem',
        icon: 'computer-desktop',
        tab: JSON.stringify([{ id: tabs[4].id }]),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        menu_id: menus[3].id,
        name: 'Konfigurasi',
        path: 'konfigurasi',
        icon: 'wrench-screwdriver',
        tab: JSON.stringify([{ id: tabs[5].id }]),
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
    skipDuplicates: true,
  });
}
