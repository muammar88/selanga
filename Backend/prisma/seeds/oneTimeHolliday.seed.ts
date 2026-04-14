import { PrismaClient } from '@prisma/client';

export default async function oneTimeHollidaySeed(prisma: PrismaClient) {
  const currentYear = new Date().getFullYear();

  await prisma.oneTimeHolliday.createMany({
    data: [
      {
        sekolah_id: 1,
        holiday: new Date(`${currentYear}-02-08`),
        desc: "Isra Mi'raj",
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 1,
        holiday: new Date(`${currentYear}-03-11`),
        desc: 'Hari Raya Nyepi',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 1,
        holiday: new Date(`${currentYear}-04-10`),
        desc: 'Hari Raya Idul Fitri',
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
    skipDuplicates: true,
  });
}
