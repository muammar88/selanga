import { PrismaClient } from '@prisma/client';

export default async function subMenuSeed(prisma: PrismaClient) {
  const tabs = await prisma.tab.findMany({
    select: { id: true },
  });

  if (tabs.length === 0) return;

  // Map menu names to IDs for safer reference
  const menus = await prisma.menu.findMany();
  const getMenuId = (name: string) => menus.find(m => m.name === name)?.id;

  const subMenusData = [
    {
      menu_name: 'Absensi',
      name: 'Absensi Pegawai',
      icon: 'user-heart',
      path: 'absensi_pegawai',
      tab: JSON.stringify([
        { id: tabs[1].id },
        { id: tabs[9].id },
        { id: tabs[10].id },
        { id: tabs[36].id },
        { id: tabs[11].id },
      ]),
    },
    {
      menu_name: 'Absensi',
      name: 'Absensi Siswa',
      icon: 'hourglass',
      path: 'absensi_siswa',
      tab: JSON.stringify([{ id: tabs[2].id }]),
    },
    {
      menu_name: 'Pegawai',
      name: 'Daftar Pegawai',
      icon: 'address-book',
      path: 'daftar_pegawai',
      tab: JSON.stringify([{ id: tabs[3].id }]),
    },
    {
      menu_name: 'Siswa',
      name: 'Daftar Siswa',
      icon: 'id',
      path: 'daftar_siswa',
      tab: JSON.stringify([
        { id: tabs[4].id },
        { id: tabs[14].id },
        { id: tabs[24].id },
        { id: tabs[35].id },
        { id: tabs[38].id },
      ]),
    },
    {
      menu_name: 'Siswa',
      name: 'Ruangan & Jurusan',
      icon: 'chalkboard',
      path: 'daftar_ruangan_jurusan',
      tab: JSON.stringify([{ id: tabs[12].id }, { id: tabs[23].id }]),
    },
    {
      menu_name: 'Siswa',
      name: 'Mata Pelajaran',
      icon: 'chalkboard',
      path: 'daftar_mata_pelajaran',
      tab: JSON.stringify([{ id: tabs[13].id }]),
    },
    {
      menu_name: 'Siswa',
      name: 'SPP',
      icon: 'chalkboard',
      path: 'spp',
      tab: JSON.stringify([
        { id: tabs[26].id },
        { id: tabs[28].id },
        { id: tabs[27].id },
        { id: tabs[29].id },
      ]),
    },
    {
      menu_name: 'Publik',
      name: 'Berita & Pengumuman',
      icon: 'news',
      path: 'berita_pengumuman',
      tab: JSON.stringify([
        { id: tabs[41].id },
        { id: tabs[39].id },
        { id: tabs[5].id },
        { id: tabs[30].id },
        { id: tabs[31].id },
        { id: tabs[40].id },
      ]),
    },
    {
      menu_name: 'Publik',
      name: 'Profil Sekolah',
      icon: 'info-circle',
      path: 'profil_sekolah',
      tab: JSON.stringify([
        { id: tabs[43].id },
        { id: tabs[44].id },
        { id: tabs[42].id },
      ]),
    },
    {
      menu_name: 'Publik',
      name: 'PPDB',
      icon: 'user-plus',
      path: 'ppdb',
      tab: JSON.stringify([
        { id: tabs[19].id },
        { id: tabs[45].id },
        { id: tabs[20].id },
        { id: tabs[22].id },
        { id: tabs[21].id },
      ]),
    },
    {
      menu_name: 'Laporan',
      name: 'Laporan Umum',
      icon: 'chart-area',
      path: 'laporan_umum',
      tab: JSON.stringify([{ id: tabs[6].id }]),
    },
    {
      menu_name: 'Laporan',
      name: 'Laporan Absensi',
      icon: 'chart-area',
      path: 'laporan_absensi',
      tab: JSON.stringify([{ id: tabs[7].id }]),
    },
    {
      menu_name: 'Pengaturan',
      name: 'Pengaturan Umum',
      icon: 'cogs',
      path: 'pengaturan_umum',
      tab: JSON.stringify([{ id: tabs[8].id }]),
    },
    {
      menu_name: 'Pengaturan',
      name: 'Daftar Grup',
      icon: 'users',
      path: 'pengaturan_umum',
      tab: JSON.stringify([{ id: tabs[15].id }]),
    },
    {
      menu_name: 'Pengaturan',
      name: 'Daftar Pengguna',
      icon: 'user',
      path: 'daftar_pengguna',
      tab: JSON.stringify([{ id: tabs[16].id }]),
    },
    {
      menu_name: 'Pengaturan',
      name: 'Sistem Log',
      icon: 'cogs',
      path: 'sistem_log',
      tab: JSON.stringify([{ id: tabs[17].id }]),
    },
    {
      menu_name: 'Pengaturan',
      name: 'Telegram',
      icon: 'cogs',
      path: 'telegram',
      tab: JSON.stringify([{ id: tabs[32].id }, { id: tabs[33].id }]),
    },
    {
      menu_name: 'Pengaturan',
      name: 'API & Langganan',
      icon: 'cogs',
      path: 'api_langganan',
      tab: JSON.stringify([{ id: tabs[18].id }, { id: tabs[25].id }]),
    },
  ];

  for (const sub of subMenusData) {
    const menu_id = getMenuId(sub.menu_name);
    if (!menu_id) continue;

    const { menu_name, ...subData } = sub;

    const existing = await prisma.submenu.findFirst({
      where: { name: sub.name, menu_id: menu_id },
    });

    if (!existing) {
      await prisma.submenu.create({
        data: {
          ...subData,
          menu_id: menu_id,
          created_at: new Date(),
          updated_at: new Date(),
        },
      });
    } else {
      await prisma.submenu.update({
        where: { id: existing.id },
        data: {
          ...subData,
          menu_id: menu_id,
          updated_at: new Date(),
        },
      });
    }
  }
}
