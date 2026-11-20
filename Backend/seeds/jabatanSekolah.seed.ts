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
      {
        sekolah_id: 1,
        name: 'Guru',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 1,
        name: 'Teknisi',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 2,
        name: 'Kepala Sekolah',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 2,
        name: 'Guru',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 2,
        name: 'Teknisi',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 3,
        name: 'Kepala Sekolah',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 3,
        name: 'Guru',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 3,
        name: 'Teknisi',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 4,
        name: 'Kepala Sekolah',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 4,
        name: 'Guru',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 4,
        name: 'Teknisi',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 5,
        name: 'Kepala Sekolah',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 5,
        name: 'Guru',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 5,
        name: 'Teknisi',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 6,
        name: 'Kepala Sekolah',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 6,
        name: 'Guru',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 6,
        name: 'Teknisi',
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
    skipDuplicates: true,
  });
}
