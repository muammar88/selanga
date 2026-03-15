import bcrypt from 'bcrypt';

export default async function sekolahSeed(prisma) {
  const password = await bcrypt.hash('password123', 10);

  const data = [
    {
      name: 'SMAN 1 Banda Aceh',
      username: 'sman1bna',
      alamat: 'Jl. Prof. A. Majid Ibrahim I No.7, Banda Aceh',
    },
    {
      name: 'SMAN 2 Banda Aceh',
      username: 'sman2bna',
      alamat: 'Jl. Teuku Umar No.477, Banda Aceh',
    },
    {
      name: 'SMAN 3 Banda Aceh',
      username: 'sman3bna',
      alamat: 'Jl. Syiah Kuala No.1, Banda Aceh',
    },
    {
      name: 'SMA Lab School Unsyiah',
      username: 'labschool',
      alamat: 'Jl. Syamsuddin Mahmud No.2, Banda Aceh',
    },
    {
      name: 'SMAN 10 Fajar Harapan',
      username: 'sman10fh',
      alamat: 'Jl. Fajar Harapan, Banda Aceh',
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
        ), // 1 year from now
        theme_path: 'default',
        created_at: new Date(),
        updated_at: new Date(),
      },
    });
  }
}
