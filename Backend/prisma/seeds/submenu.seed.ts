export default async function submenuSeed(prisma) {
  const masterMenu = await prisma.menu.findFirst({
    where: { name: 'Master Data' },
  });

  if (!masterMenu) {
    throw new Error(
      'Menu "Master Data" tidak ditemukan. Jalankan menu seed terlebih dahulu.',
    );
  }

  await prisma.submenu.createMany({
    data: [
      {
        menu_id: masterMenu.id,
        name: 'User',
        path: '/master/user',
        icon: 'user',
        tab: 'master',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        menu_id: masterMenu.id,
        name: 'Role',
        path: '/master/role',
        icon: 'shield',
        tab: 'master',
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
    skipDuplicates: true,
  });
}
