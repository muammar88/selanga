import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

export default async function pegawaiSeed(prisma: PrismaClient) {
  const password = await bcrypt.hash('halim', 10);

  await prisma.pegawai.createMany({
    data: [
      {
        sekolah_id: 1,
        name: 'Halim Sutrisno',
        nip: '123456789',
        jabatan_id: 1,
        gender: 'laki_laki',
        status_pegawai: 'pns',
        status_aktif: 'aktif',
        username: 'halim',
        password: password,
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
    skipDuplicates: true,
  });
}
