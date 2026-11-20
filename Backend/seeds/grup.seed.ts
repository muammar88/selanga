import { PrismaClient } from '@prisma/client';

export default async function groupSekolahSeed(prisma: PrismaClient) {
  await prisma.groupSekolah.createMany({
    data: [
      {
        sekolah_id: 1,
        name: 'Guru Umum',
        access: {
          menus: [1], // Memberi default akses ke dashboard utama atau sejenisnya
          submenus: [],
          tabs: [1, 38],
        },
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 1,
        name: 'Tata Usaha / Administrasi',
        access: {
          menus: [1, 2, 3],
          submenus: [],
          tabs: [],
        },
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        sekolah_id: 2,
        name: 'Guru',
        access: {
          menus: [1],
          submenus: [],
          tabs: [],
        },
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
    skipDuplicates: true,
  });
}
