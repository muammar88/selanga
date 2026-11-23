import { PrismaClient } from '@prisma/client';
import { indexUniqueReferences, requireReference } from './seedReference';

export default async function subMenuSeed(prisma: PrismaClient) {
  const seedName = 'subMenu.seed.ts';
  const tabs = await prisma.tab.findMany({
    select: { id: true, path: true },
  });

  const menus = await prisma.menu.findMany({
    select: { id: true, name: true },
  });

  const subMenusData = [
    {
      menu_name: 'Absensi',
      name: 'Absensi Pegawai',
      icon: 'user-check',
      path: 'absensi_pegawai',
      tab_paths: [
        'riwayat_absensi_pegawai',
        'riwayat_izin_pegawai',
        'daftar_hari_libur',
        'daftar_hari_libur_tahunan',
        'waktu_kerja',
      ],
    },
    {
      menu_name: 'Absensi',
      name: 'Absensi Siswa',
      icon: 'calendar-check',
      path: 'absensi_siswa',
      tab_paths: [
        'riwayat_absensi_siswa',
        'jenis_absensi_umum',
        'jadwal_absensi_umum',
      ],
    },
    {
      menu_name: 'Absensi',
      name: 'Absensi Mata Pelajaran',
      icon: 'book',
      path: 'absensi_mata_pelajaran',
      tab_paths: ['riwayat_absensi_mata_pelajaran'],
    },
    {
      menu_name: 'Pegawai',
      name: 'Daftar Pegawai',
      icon: 'users-group',
      path: 'daftar_pegawai',
      tab_paths: ['daftar_pegawai'],
    },
    {
      menu_name: 'Siswa',
      name: 'Daftar Siswa',
      icon: 'school',
      path: 'daftar_siswa',
      tab_paths: ['daftar_siswa', 'orang_tua_wali'],
    },
    {
      menu_name: 'Siswa',
      name: 'Ruangan & Jurusan',
      icon: 'building-community',
      path: 'daftar_ruangan_jurusan',
      tab_paths: ['daftar_ruangan', 'daftar_jurusan'],
    },
    {
      menu_name: 'Siswa',
      name: 'Akademik',
      icon: 'books',
      path: 'akademik',
      tab_paths: [
        'daftar_mata_pelajaran',
        'jadwal_mata_pelajaran',
        'daftar_kelas',
        'tahun_ajaran',
      ],
    },
    {
      menu_name: 'Siswa',
      name: 'SPP',
      icon: 'cash',
      path: 'spp',
      tab_paths: [
        'riwayat_pembayaran_spp',
        'siswa_belum_bayar_spp',
        'ringkasan_pembayaran_spp',
        'biaya_spp',
      ],
    },
    {
      menu_name: 'Publik',
      name: 'Berita & Pengumuman',
      icon: 'news',
      path: 'berita_pengumuman',
      tab_paths: [
        'hero_settings',
        'daftar_pengumuman',
        'daftar_berita',
        'gallery',
        'agenda_kegiatan_sekolah',
        'daftar_prestasi',
      ],
    },
    {
      menu_name: 'Publik',
      name: 'Profil Sekolah',
      icon: 'building-bank',
      path: 'profil_sekolah',
      tab_paths: ['visi_misi_tujuan', 'struktur_organisasi', 'ekstrakulikuler'],
    },
    {
      menu_name: 'Publik',
      name: 'PPDB',
      icon: 'user-plus',
      path: 'ppdb',
      tab_paths: [
        'ppdb',
        'jalur_ppdb',
        'pendaftar_ppdb',
        'pendaftar_ppdb_lulus',
        'laporan_ppdb',
      ],
    },
    {
      menu_name: 'Laporan',
      name: 'Laporan Umum',
      icon: 'report-analytics',
      path: 'laporan_umum',
      tab_paths: ['laporan_umum'],
    },
    {
      menu_name: 'Laporan',
      name: 'Laporan Absensi',
      icon: 'report',
      path: 'laporan_absensi',
      tab_paths: ['laporan_absensi'],
    },
    {
      menu_name: 'Pengaturan',
      name: 'Pengaturan Umum',
      icon: 'settings',
      path: 'pengaturan_umum',
      tab_paths: ['pengaturan'],
    },
    {
      menu_name: 'Pengaturan',
      name: 'Daftar Grup',
      icon: 'users',
      path: 'pengaturan_umum',
      tab_paths: ['daftar_grup'],
    },
    {
      menu_name: 'Pengaturan',
      name: 'Daftar Pengguna',
      icon: 'users',
      path: 'daftar_pengguna',
      tab_paths: ['daftar_pengguna'],
    },
    {
      menu_name: 'Pengaturan',
      name: 'Sistem Log',
      icon: 'logs',
      path: 'sistem_log',
      tab_paths: ['sistem_log'],
    },
    {
      menu_name: 'Pengaturan',
      name: 'Telegram',
      icon: 'brand-telegram',
      path: 'telegram',
      tab_paths: ['pesan_telegram', 'settings_telegram'],
    },
    {
      menu_name: 'Pengaturan',
      name: 'API & Langganan',
      icon: 'api',
      path: 'api_langganan',
      tab_paths: ['api', 'riwayat_berlangganan'],
    },
  ];

  const requiredTabPaths = new Set(
    subMenusData.flatMap((submenu) => submenu.tab_paths),
  );
  const requiredMenuNames = new Set(
    subMenusData.map((submenu) => submenu.menu_name),
  );
  const tabsByPath = indexUniqueReferences(
    tabs,
    (tab) =>
      tab.path && requiredTabPaths.has(tab.path) ? tab.path : undefined,
    seedName,
    'path tab sekolah',
  );
  const menusByName = indexUniqueReferences(
    menus,
    (menu) =>
      menu.name && requiredMenuNames.has(menu.name) ? menu.name : undefined,
    seedName,
    'nama menu induk sekolah',
  );

  const resolvedSubMenus = subMenusData.map((submenu) => {
    const menu = requireReference(
      menusByName,
      submenu.menu_name,
      seedName,
      'menu induk sekolah',
      'menuSeed',
    );
    const tab = JSON.stringify(
      submenu.tab_paths.map((path) => ({
        id: requireReference(
          tabsByPath,
          path,
          seedName,
          'tab sekolah',
          'tabSeed',
        ).id,
      })),
    );

    return {
      menu_id: menu.id,
      name: submenu.name,
      icon: submenu.icon,
      path: submenu.path,
      tab,
    };
  });

  const requiredSubmenuIdentities = new Set(
    resolvedSubMenus.map((submenu) => `${submenu.menu_id}:${submenu.name}`),
  );
  const existingSubMenus = await prisma.submenu.findMany({
    select: { id: true, menu_id: true, name: true },
  });
  const existingSubMenusByIdentity = indexUniqueReferences(
    existingSubMenus,
    (submenu) =>
      submenu.name &&
      requiredSubmenuIdentities.has(`${submenu.menu_id}:${submenu.name}`)
        ? `${submenu.menu_id}:${submenu.name}`
        : undefined,
    seedName,
    'identitas submenu (menu_id dan nama)',
  );

  for (const submenu of resolvedSubMenus) {
    const identity = `${submenu.menu_id}:${submenu.name}`;
    const existing = existingSubMenusByIdentity.get(identity);

    if (!existing) {
      await prisma.submenu.create({
        data: {
          ...submenu,
          created_at: new Date(),
          updated_at: new Date(),
        },
      });
    } else {
      await prisma.submenu.update({
        where: { id: existing.id },
        data: {
          ...submenu,
          updated_at: new Date(),
        },
      });
    }
  }
}
