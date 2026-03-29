import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

export default async function sekolahSeed(prisma: PrismaClient) {
  const password = await bcrypt.hash('admin', 10);

  const data = [
    {
      uuid: '550e8400-e29b-41d4-a716-446655440000',
      icon: 'sman9.ico',
      name: 'SMAN 1 Banda Aceh',
      username: 'admin',
      alamat: 'Jl. Prof. A. Majid Ibrahim I No.7, Banda Aceh',
      description:
        'Sekolah unggulan di Banda Aceh dengan fokus pada prestasi akademik dan karakter siswa.',
    },
    {
      uuid: '6ba7b810-9dad-11d1-80b4-00c04fd430c8',
      icon: 'icons.ico',
      name: 'SMAN 2 Banda Aceh',
      username: 'sman2bna',
      alamat: 'Jl. Teuku Umar No.477, Banda Aceh',
      description:
        'Sekolah negeri dengan lingkungan belajar modern dan fasilitas lengkap.',
    },
    {
      uuid: '6ba7b811-9dad-11d1-80b4-00c04fd430c8',
      icon: 'icons.ico',
      name: 'SMAN 3 Banda Aceh',
      username: 'sman3bna',
      alamat: 'Jl. Syiah Kuala No.1, Banda Aceh',
      description:
        'Menyediakan pendidikan berkualitas dengan pendekatan inovatif.',
    },
    {
      uuid: '6ba7b812-9dad-11d1-80b4-00c04fd430c8',
      icon: 'favicon.ico',
      name: 'SMA Lab School Unsyiah',
      username: 'labschool',
      alamat: 'Jl. Syamsuddin Mahmud No.2, Banda Aceh',
      description:
        'Sekolah laboratorium yang mengintegrasikan teknologi dan riset dalam pembelajaran.',
    },
    {
      uuid: '6ba7b813-9dad-11d1-80b4-00c04fd430c8',
      icon: 'favicon.ico',
      name: 'SMAN 10 Fajar Harapan',
      username: 'sman10fh',
      alamat: 'Jl. Fajar Harapan, Banda Aceh',
      description:
        'Sekolah berbasis nilai islami dengan fokus pada pembentukan karakter siswa.',
    },
  ];

  for (const item of data) {
    await prisma.sekolah.upsert({
      where: { username: item.username },
      update: {},
      create: {
        ...item,
        password,
        logo: 'default.webp',
        subscription_start_at: new Date(),
        subscription_end_at: new Date(
          new Date().setFullYear(new Date().getFullYear() + 1),
        ),
        theme_path: 'default',
        created_at: new Date(),
        updated_at: new Date(),
      },
    });
  }
}
