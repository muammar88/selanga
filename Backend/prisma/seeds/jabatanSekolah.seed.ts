import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

export default async function jabatanSekolahSeed(prisma: PrismaClient) {
  // const password = await bcrypt.hash('halim', 10);

  await prisma.jabatanSekolah.createMany({
    data: [
      {
        sekolah_id: 1,
        name: 'Kepala Sekolah',
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
    skipDuplicates: true,
  });
}
