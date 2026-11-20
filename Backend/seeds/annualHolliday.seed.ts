import { PrismaClient } from '@prisma/client';

export default async function annualHollidaySeed(prisma: PrismaClient) {
  await prisma.annualHolliday.createMany({
    data: [
      {
        sekolah_id: 1,
        day: 1,
        month: 1,
        desc: 'Tahun Baru Masehi',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 1,
        day: 1,
        month: 5,
        desc: 'Hari Buruh Internasional',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 1,
        day: 1,
        month: 6,
        desc: 'Hari Lahir Pancasila',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 1,
        day: 17,
        month: 8,
        desc: 'Hari Kemerdekaan Republik Indonesia',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 1,
        day: 25,
        month: 12,
        desc: 'Hari Raya Natal',
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
    skipDuplicates: true,
  });
}
