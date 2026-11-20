import { PrismaClient } from '@prisma/client';

export default async function ppdbSeed(prisma: PrismaClient) {
  await prisma.ppdb.createMany({
    data: [
      {
        sekolah_id: 1,
        tahun_ajaran_id: 1,
        name: 'PPDB Tahun Ajaran 2023/2024',
        active: true,
        description: 'PPDB untuk tahun ajaran 2023/2024',
        whatsapp: '081234567890',
        start_date: new Date('2023-01-01'),
        end_date: new Date('2023-12-31'),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 2,
        tahun_ajaran_id: 2,
        name: 'PPDB Tahun Ajaran 2023/2024',
        active: true,
        description: 'PPDB untuk tahun ajaran 2023/2024',
        whatsapp: '081234567890',
        start_date: new Date('2023-01-01'),
        end_date: new Date('2023-12-31'),
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
  });
}
