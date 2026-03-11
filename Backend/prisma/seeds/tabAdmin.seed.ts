export default async function tabAdminSeed(prisma) {
  await prisma.tabAdmin.createMany({
    data: [
      {
        name: 'Dashboard',
        icon: 'fa-solid fa-house',
        path: 'dashboard',
        desc: 'Dashboard aplikasi yang menampilkan ringkasan informasi dan menu navigasi utama.',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Daftar Sekolah',
        icon: 'fa-solid fa-house',
        path: 'daftar_sekolah',
        desc: 'Dashboard aplikasi yang menampilkan ringkasan informasi dan menu navigasi utama.',
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
    skipDuplicates: true,
  });
}
