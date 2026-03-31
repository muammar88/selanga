import { PrismaClient } from '@prisma/client';

export default async function subMenuSeed(prisma: PrismaClient) {
  // Ambil semua tab dari TabAdmin
  const tabs = await prisma.tab.findMany({
    select: { id: true },
  });

  if (tabs.length === 0) return;

  console.log('Tab----');
  console.log(tabs.length);
  console.log(tabs);
  console.log(tabs[0].id);
  console.log(tabs[7].id);
  console.log('Tab----');

  await prisma.submenu.createMany({
    data: [
      {
        menu_id: 2,
        name: 'Absensi Pegawai',
        icon: 'user-clock',
        path: 'absensi_pegawai',
        tab: JSON.stringify([
          { id: tabs[1].id },
          { id: tabs[9].id },
          { id: tabs[10].id },
          { id: tabs[11].id },
        ]),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        menu_id: 2,
        name: 'Absensi Siswa',
        icon: 'hourglass-end',
        path: 'absensi_siswa',
        tab: JSON.stringify([{ id: tabs[2].id }]),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        menu_id: 3,
        name: 'Daftar Pegawai',
        icon: 'address-card',
        path: 'daftar_pegawai',
        tab: JSON.stringify([{ id: tabs[3].id }]),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        menu_id: 4,
        name: 'Daftar Siswa',
        icon: 'id-card',
        path: 'daftar_siswa',
        tab: JSON.stringify([
          { id: tabs[4].id },
          { id: tabs[14].id },
          { id: tabs[24].id },
        ]),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        menu_id: 4,
        name: 'Ruangan & Jurusan',
        icon: 'fa-chalkboard-user',
        path: 'daftar_ruangan_jurusan',
        tab: JSON.stringify([{ id: tabs[12].id }, { id: tabs[23].id }]),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        menu_id: 4,
        name: 'Mata Pelajaran',
        icon: 'fa-chalkboard-user',
        path: 'daftar_mata_pelajaran',
        tab: JSON.stringify([{ id: tabs[13].id }]),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        menu_id: 4,
        name: 'SPP',
        icon: 'fa-chalkboard-user',
        path: 'spp',
        tab: JSON.stringify([
          { id: tabs[26].id },
          { id: tabs[28].id },
          { id: tabs[27].id },
          { id: tabs[29].id },
        ]),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        menu_id: 5,
        name: 'Publish',
        icon: 'newspaper',
        path: 'publish',
        tab: JSON.stringify([
          { id: tabs[5].id },
          { id: tabs[30].id },
          { id: tabs[31].id },
        ]),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        menu_id: 5,
        name: 'PPDB',
        icon: 'user-plus',
        path: 'ppdb',
        tab: JSON.stringify([
          { id: tabs[19].id },
          { id: tabs[20].id },
          { id: tabs[22].id },
          { id: tabs[21].id },
        ]),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        menu_id: 6,
        name: 'Laporan Umum',
        icon: 'chart-area',
        path: 'laporan_umum',
        tab: JSON.stringify([{ id: tabs[6].id }]),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        menu_id: 6,
        name: 'Laporan Absensi',
        icon: 'chart-area',
        path: 'laporan_absensi',
        tab: JSON.stringify([{ id: tabs[7].id }]),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        menu_id: 7,
        name: 'Pengaturan Umum',
        icon: 'cogs',
        path: 'pengaturan_umum',
        tab: JSON.stringify([{ id: tabs[8].id }]),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        menu_id: 7,
        name: 'Daftar Grup',
        icon: 'fa-users',
        path: 'pengaturan_umum',
        tab: JSON.stringify([{ id: tabs[15].id }]),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        menu_id: 7,
        name: 'Daftar Pengguna',
        icon: 'user',
        path: 'daftar_pengguna',
        tab: JSON.stringify([{ id: tabs[16].id }]),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        menu_id: 7,
        name: 'Sistem Log',
        icon: 'cogs',
        path: 'sistem_log',
        tab: JSON.stringify([{ id: tabs[17].id }]),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        menu_id: 7,
        name: 'Whatsapp',
        icon: 'cogs',
        path: 'whatsapp',
        tab: JSON.stringify([{ id: tabs[32].id }, { id: tabs[33].id }]),
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        menu_id: 7,
        name: 'API & Langganan',
        icon: 'cogs',
        path: 'api_langganan',
        tab: JSON.stringify([{ id: tabs[18].id }, { id: tabs[25].id }]),
        created_at: new Date(),
        updated_at: new Date(),
      },
    ],
    skipDuplicates: true,
  });
}
