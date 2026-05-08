import { PrismaClient } from '@prisma/client';

export default async function sppSeed(prisma: PrismaClient) {
  const sekolahIds = [1, 2, 3, 4, 5];
  const data: any[] = [];

  for (const sekolah_id of sekolahIds) {
    console.log("-----Sekolah ID");
    console.log(sekolah_id);
    console.log("-----Sekolah ID");
    data.push(
      {
        sekolah_id,
        level: 10,
        amount: 200000 + sekolah_id * 10000,
        active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id,
        level: 11,
        amount: 220000 + sekolah_id * 10000,
        active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id,
        level: 12,
        amount: 240000 + sekolah_id * 10000,
        active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
    );
  }

  await prisma.spp.createMany({
    data,
    skipDuplicates: true,
  });
}
