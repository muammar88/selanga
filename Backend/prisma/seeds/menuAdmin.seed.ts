export default async function menuSeed(prisma) {
  // Ambil semua tab dari TabAdmin
  const tabs = await prisma.tabAdmin.findMany({
    select: { id: true },
  });

  if (tabs.length === 0) return;

  await prisma.menuAdmin.createMany({
    data: [
      {
        name: 'Dashboard',
        path: 'dashboard',
        icon: 'fas fa-home',
        tab: JSON.stringify([{ id: tabs[0].id }]),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Sekolah',
        path: '#',
        icon: 'fas fa-home',
        tab: '',
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
    skipDuplicates: true,
  });
}
