export default async function workDaySeed(prisma) {
  const days = [
    'Minggu',
    'Senin',
    'Selasa',
    'Rabu',
    'Kamis',
    "Jum'at",
    'Sabtu',
  ];

  await prisma.workDay.createMany({
    data: days.map((name) => ({
      name,
      created_at: new Date(),
      updated_at: new Date(),
    })),
    skipDuplicates: true,
  });
}
