import { PrismaClient } from '@prisma/client';

export default async function userSekolahSeed(prisma: PrismaClient) {
  await prisma.userSekolah.createMany({
    data: [
      {
        sekolah_id: 1,
        pegawai_id: 1,
        group_id: 1,
        created_at: new Date(),
        updated_at: new Date(),
      },
      //   {
      //     sekolah_id: 1,
      //     name: 'Tata Usaha / Administrasi',
      //     access: {
      //       menus: [1, 2, 3],
      //       submenus: [],
      //       tabs: [],
      //     },
      //     created_at: new Date(),
      //     updated_at: new Date(),
      //   },
      //   {
      //     sekolah_id: 2,
      //     name: 'Guru',
      //     access: {
      //       menus: [1],
      //       submenus: [],
      //       tabs: [],
      //     },
      //     created_at: new Date(),
      //     updated_at: new Date(),
      //   },
    ],
    skipDuplicates: true,
  });
}
