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

  console.log('-----');
  console.log(tabs);
  console.log('-----');

  await prisma.subMenuAdmin.createMany({
    data: [
      {
        menu_id: menus[1].id,
        name: 'Daftar Sekolah',
        path: 'daftar_sekolah',
        icon: 'fas fa-home',
        tab: JSON.stringify([{ id: tabs[1].id }]),
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
    skipDuplicates: true,
  });
}
