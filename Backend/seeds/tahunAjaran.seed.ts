import { PrismaClient } from '@prisma/client';

export default async function tahunAjaranSeed(prisma: PrismaClient) {
  await prisma.tahunAjaran.createMany({
    data: [
      {
        sekolah_id: 1,
        name: 'Tahun Ajaran 2023/2024',
        start_date: new Date('2023-07-01'),
        end_date: new Date('2024-06-30'),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 2,
        name: 'Tahun Ajaran 2023/2024',
        start_date: new Date('2023-07-01'),
        end_date: new Date('2024-06-30'),
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
  });
}
