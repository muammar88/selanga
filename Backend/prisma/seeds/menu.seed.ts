export default async function menuSeed(prisma) {
  await prisma.menu.createMany({
    data: [
      {
        name: 'Dashboard',
        path: '/dashboard',
        icon: 'dashboard',
        tab: 'main',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Master Data',
        path: '/master',
        icon: 'database',
        tab: 'main',
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
    skipDuplicates: true,
  });
}
