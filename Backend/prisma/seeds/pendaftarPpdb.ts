import { PrismaClient } from '@prisma/client';

export default async function pendaftarPpdbSeed(prisma: PrismaClient) {
  await prisma.pendaftarPpdb.createMany({
    data: [
      {
        sekolah_id: 2,
        ppdb_id: 1,
        name: 'John Doe',
        nem: '3322112211',
        status_lulus: 'pending',
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
  });
}
