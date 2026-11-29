import { PrismaClient } from '@prisma/client';
import menuSeed from '../../seeds/menu.seed';
import menuAdminSeed from '../../seeds/menuAdmin.seed';
import subMenuSeed from '../../seeds/subMenu.seed';
import subMenuAdminSeed from '../../seeds/subMenuAdmin.seed';

type StoredRecord = {
  id: number;
  [key: string]: any;
};

class MemoryModel {
  items: StoredRecord[];
  findMany = jest.fn(
    async ({ where }: { where?: Record<string, any> } = {}) =>
      [...this.items]
        .reverse()
        .filter((item) => {
          if (!where) return true;
          if (typeof where.path === 'string' && item.path !== where.path) {
            return false;
          }
          if (
            where.path?.in &&
            !where.path.in.includes(item.path)
          ) {
            return false;
          }
          if (typeof where.name === 'string' && item.name !== where.name) {
            return false;
          }
          if (
            typeof where.menu_id === 'number' &&
            item.menu_id !== where.menu_id
          ) {
            return false;
          }
          return true;
        })
        .map((item) => ({ ...item })),
  );
  create = jest.fn(async ({ data }: { data: Record<string, any> }) => {
    const record = {
      id: this.nextId(),
      ...data,
    };
    this.items.push(record);
    return { ...record };
  });
  update = jest.fn(
    async ({
      where,
      data,
    }: {
      where: { id: number };
      data: Record<string, any>;
    }) => {
      const index = this.items.findIndex((item) => item.id === where.id);
      if (index < 0) throw new Error(`Record ${where.id} tidak ditemukan`);

      const updated = { ...this.items[index], ...data };
      this.items[index] = updated;
      return { ...updated };
    },
  );
  delete = jest.fn(async ({ where }: { where: { id: number } }) => {
    const index = this.items.findIndex((item) => item.id === where.id);
    if (index < 0) throw new Error(`Record ${where.id} tidak ditemukan`);
    return this.items.splice(index, 1)[0];
  });

  constructor(
    items: StoredRecord[] = [],
    private readonly startId = 10_000,
  ) {
    this.items = items.map((item) => ({ ...item }));
  }

  private nextId() {
    const highestId = this.items.reduce(
      (highest, item) => Math.max(highest, item.id),
      this.startId,
    );
    return highestId + 1;
  }
}

class MemoryPrisma {
  tab = new MemoryModel();
  tabAdmin = new MemoryModel([], 20_000);
  menu = new MemoryModel([], 30_000);
  menuAdmin = new MemoryModel([], 40_000);
  submenu = new MemoryModel([], 50_000);
  subMenuAdmin = new MemoryModel([], 60_000);

  asPrisma() {
    return this as unknown as PrismaClient;
  }
}

const SCHOOL_TAB_PATHS = [
  'ringkasan',
  'pembayaran_spp',
  'riwayat_absensi_pegawai',
  'riwayat_izin_pegawai',
  'daftar_hari_libur',
  'daftar_hari_libur_tahunan',
  'waktu_kerja',
  'riwayat_absensi_siswa',
  'riwayat_absensi_mata_pelajaran',
  'jenis_absensi_umum',
  'jadwal_absensi_umum',
  'daftar_pegawai',
  'daftar_siswa',
  'pengaturan_kartu_siswa',
  'cetak_kartu_siswa',
  'jadwal_mata_pelajaran',
  'daftar_kelas',
  'orang_tua_wali',
  'tahun_ajaran',
  'daftar_ruangan',
  'daftar_jurusan',
  'daftar_mata_pelajaran',
  'riwayat_pembayaran_spp',
  'siswa_belum_bayar_spp',
  'ringkasan_pembayaran_spp',
  'biaya_spp',
  'hero_settings',
  'daftar_pengumuman',
  'daftar_berita',
  'gallery',
  'agenda_kegiatan_sekolah',
  'daftar_prestasi',
  'visi_misi_tujuan',
  'struktur_organisasi',
  'ekstrakulikuler',
  'ppdb',
  'jalur_ppdb',
  'pendaftar_ppdb',
  'pendaftar_ppdb_lulus',
  'laporan_ppdb',
  'laporan_umum',
  'laporan_absensi',
  'pengaturan',
  'daftar_grup',
  'daftar_pengguna',
  'sistem_log',
  'pesan_telegram',
  'settings_telegram',
  'api',
  'riwayat_berlangganan',
  'riwayat_izin_absen_siswa',
];

const ADMIN_TAB_PATHS = [
  'ringkasan',
  'statistik_sekolah',
  'daftar_sekolah',
  'riwayat_pembayaran_langganan',
  'grup_pengguna',
  'pengguna',
  'backup_restore',
  'daftar_broker',
  'riwayat_pembayaran_fee_broker',
  'broadcast',
  'system_log_sekolah',
  'system_log_administrator',
];

const EXPECTED_SCHOOL_MENU_TABS: Record<string, string[]> = {
  Dashboard: ['ringkasan', 'pembayaran_spp'],
};

const EXPECTED_SCHOOL_SUBMENU_TABS: Record<string, string[]> = {
  'Absensi Pegawai': [
    'riwayat_absensi_pegawai',
    'riwayat_izin_pegawai',
    'daftar_hari_libur',
    'daftar_hari_libur_tahunan',
    'waktu_kerja',
  ],
  'Absensi Siswa': [
    'riwayat_absensi_siswa',
    'riwayat_absensi_mata_pelajaran',
    'jenis_absensi_umum',
    'jadwal_absensi_umum',
  ],
  'Daftar Pegawai': ['daftar_pegawai'],
  'Daftar Siswa': [
    'daftar_siswa',
    'pengaturan_kartu_siswa',
    'cetak_kartu_siswa',
    'orang_tua_wali',
  ],
  'Ruangan & Jurusan': ['daftar_ruangan', 'daftar_jurusan'],
  Akademik: [
    'daftar_mata_pelajaran',
    'jadwal_mata_pelajaran',
    'daftar_kelas',
    'tahun_ajaran',
  ],
  SPP: [
    'riwayat_pembayaran_spp',
    'siswa_belum_bayar_spp',
    'ringkasan_pembayaran_spp',
    'biaya_spp',
  ],
  'Berita & Pengumuman': [
    'hero_settings',
    'daftar_pengumuman',
    'daftar_berita',
    'gallery',
    'agenda_kegiatan_sekolah',
    'daftar_prestasi',
  ],
  'Profil Sekolah': [
    'visi_misi_tujuan',
    'struktur_organisasi',
    'ekstrakulikuler',
  ],
  PPDB: [
    'ppdb',
    'jalur_ppdb',
    'pendaftar_ppdb',
    'pendaftar_ppdb_lulus',
    'laporan_ppdb',
  ],
  'Laporan Umum': ['laporan_umum'],
  'Laporan Absensi': ['laporan_absensi'],
  'Pengaturan Umum': ['pengaturan'],
  'Daftar Grup': ['daftar_grup'],
  'Daftar Pengguna': ['daftar_pengguna'],
  'Sistem Log': ['sistem_log'],
};

const EXPECTED_ADMIN_MENU_TABS: Record<string, string[]> = {
  Dashboard: ['ringkasan', 'statistik_sekolah'],
};

const EXPECTED_ADMIN_SUBMENU_TABS: Record<string, string[]> = {
  Sekolah: ['daftar_sekolah'],
  Pembayaran: [
    'riwayat_pembayaran_langganan',
    'daftar_broker',
    'riwayat_pembayaran_fee_broker',
  ],
  Sistem: ['grup_pengguna', 'pengguna'],
  Informasi: ['broadcast'],
  'System Log': ['system_log_sekolah', 'system_log_administrator'],
};

function makeTabs(paths: string[], startId: number) {
  const specialIds = [901, 42, 710];
  return paths.map((path, index) => ({
    id: specialIds[index] ?? startId + index * 37,
    path,
  }));
}

function createPrisma() {
  const prisma = new MemoryPrisma();
  prisma.tab.items = makeTabs(SCHOOL_TAB_PATHS, 1_000);
  prisma.tabAdmin.items = makeTabs(ADMIN_TAB_PATHS, 5_000);
  return prisma;
}

function tabIds(payload: string) {
  const parsed = JSON.parse(payload);
  expect(Array.isArray(parsed)).toBe(true);
  parsed.forEach((tab: unknown) => {
    expect(tab).toEqual({
      id: expect.any(Number),
    });
  });
  return parsed.map((tab: { id: number }) => tab.id);
}

function expectedIds(
  paths: string[],
  tabs: Array<{ id: number; path: string }>,
) {
  const ids = new Map(tabs.map((tab) => [tab.path, tab.id]));
  return paths.map((path) => {
    const id = ids.get(path);
    if (id === undefined) throw new Error(`Fixture tab tidak memiliki ${path}`);
    return id;
  });
}

function writes(prisma: MemoryPrisma) {
  return [
    prisma.menu,
    prisma.menuAdmin,
    prisma.submenu,
    prisma.subMenuAdmin,
  ].reduce(
    (total, model) =>
      total + model.create.mock.calls.length + model.update.mock.calls.length,
    0,
  );
}

async function seedAll(prisma: MemoryPrisma) {
  await menuAdminSeed(prisma.asPrisma());
  await menuSeed(prisma.asPrisma());
  await subMenuAdminSeed(prisma.asPrisma());
  await subMenuSeed(prisma.asPrisma());
}

function byName(items: StoredRecord[], name: string) {
  const item = items.find((candidate) => candidate.name === name);
  if (!item) throw new Error(`Fixture tidak memiliki ${name}`);
  return item;
}

describe('seed menu dan submenu tanpa referensi positional', () => {
  it('membuat seluruh pemetaan dari path dengan urutan query acak dan ID non-berurutan', async () => {
    const prisma = createPrisma();
    const schoolTabs = makeTabs(SCHOOL_TAB_PATHS, 1_000);
    const adminTabs = makeTabs(ADMIN_TAB_PATHS, 5_000);

    await seedAll(prisma);

    expect(prisma.menu.items).toHaveLength(7);
    expect(prisma.menuAdmin.items).toHaveLength(4);
    expect(prisma.submenu.items).toHaveLength(16);
    expect(prisma.subMenuAdmin.items).toHaveLength(5);

    for (const [name, paths] of Object.entries(EXPECTED_SCHOOL_MENU_TABS)) {
      expect(tabIds(byName(prisma.menu.items, name).tab)).toEqual(
        expectedIds(paths, schoolTabs),
      );
    }
    for (const [name, paths] of Object.entries(EXPECTED_ADMIN_MENU_TABS)) {
      expect(tabIds(byName(prisma.menuAdmin.items, name).tab)).toEqual(
        expectedIds(paths, adminTabs),
      );
    }
    for (const [name, paths] of Object.entries(EXPECTED_SCHOOL_SUBMENU_TABS)) {
      expect(tabIds(byName(prisma.submenu.items, name).tab)).toEqual(
        expectedIds(paths, schoolTabs),
      );
    }
    for (const [name, paths] of Object.entries(EXPECTED_ADMIN_SUBMENU_TABS)) {
      expect(tabIds(byName(prisma.subMenuAdmin.items, name).tab)).toEqual(
        expectedIds(paths, adminTabs),
      );
    }

    const schoolSubmenus = Object.fromEntries(
      prisma.submenu.items.map((item) => [item.name, item]),
    );
    const schoolMenus = Object.fromEntries(
      prisma.menu.items.map((item) => [item.name, item]),
    );
    expect(schoolSubmenus['Absensi Pegawai'].menu_id).toBe(
      schoolMenus.Absensi.id,
    );
    expect(schoolSubmenus.PPDB.menu_id).toBe(schoolMenus.Publik.id);
    expect(schoolSubmenus['Sistem Log'].menu_id).toBe(
      schoolMenus.Pengaturan.id,
    );

    const adminSubmenus = Object.fromEntries(
      prisma.subMenuAdmin.items.map((item) => [item.name, item]),
    );
    const adminMenus = Object.fromEntries(
      prisma.menuAdmin.items.map((item) => [item.name, item]),
    );
    expect(adminSubmenus.Sekolah.menu_id).toBe(
      adminMenus['Manajemen Sekolah'].id,
    );
    expect(adminSubmenus.Pembayaran.menu_id).toBe(
      adminMenus['Manajemen Keuangan'].id,
    );
    expect(adminSubmenus.Sistem.menu_id).toBe(adminMenus.Pengaturan.id);
    expect(adminSubmenus.Informasi.menu_id).toBe(adminMenus.Pengaturan.id);
  });

  it('mempertahankan menu tanpa tab langsung dan dua submenu Pengaturan dengan path sama', async () => {
    const prisma = createPrisma();

    await seedAll(prisma);

    expect(byName(prisma.menu.items, 'Siswa').tab).toBe('');
    expect(byName(prisma.menuAdmin.items, 'Pengaturan').tab).toBe('');
    expect(byName(prisma.menuAdmin.items, 'Pengaturan').path).toBe('#');

    const pengaturanUmum = byName(prisma.submenu.items, 'Pengaturan Umum');
    const daftarGrup = byName(prisma.submenu.items, 'Daftar Grup');
    expect(pengaturanUmum.path).toBe('pengaturan_umum');
    expect(daftarGrup.path).toBe('pengaturan_umum');
    expect(pengaturanUmum.id).not.toBe(daftarGrup.id);
    expect(pengaturanUmum.menu_id).toBe(daftarGrup.menu_id);
    expect(JSON.parse(pengaturanUmum.tab)).not.toEqual(
      JSON.parse(daftarGrup.tab),
    );
  });

  it('idempoten pada pemanggilan ulang dan memperbaiki JSON existing tanpa mengubah ID atau created_at', async () => {
    const prisma = createPrisma();
    await seedAll(prisma);

    const schoolDashboard = byName(prisma.menu.items, 'Dashboard');
    const adminDashboard = byName(prisma.menuAdmin.items, 'Dashboard');
    const schoolSubmenu = byName(prisma.submenu.items, 'Absensi Pegawai');
    const adminSubmenu = byName(prisma.subMenuAdmin.items, 'Pembayaran');
    const before = {
      counts: [
        prisma.menu.items.length,
        prisma.menuAdmin.items.length,
        prisma.submenu.items.length,
        prisma.subMenuAdmin.items.length,
      ],
      ids: [
        schoolDashboard.id,
        adminDashboard.id,
        schoolSubmenu.id,
        adminSubmenu.id,
      ],
      createdAt: [
        schoolDashboard.created_at,
        adminDashboard.created_at,
        schoolSubmenu.created_at,
        adminSubmenu.created_at,
      ],
    };

    schoolDashboard.tab = '[]';
    adminDashboard.tab = '[]';
    schoolSubmenu.tab = '[]';
    adminSubmenu.tab = '[]';

    await seedAll(prisma);

    expect([
      prisma.menu.items.length,
      prisma.menuAdmin.items.length,
      prisma.submenu.items.length,
      prisma.subMenuAdmin.items.length,
    ]).toEqual(before.counts);
    expect([
      byName(prisma.menu.items, 'Dashboard').id,
      byName(prisma.menuAdmin.items, 'Dashboard').id,
      byName(prisma.submenu.items, 'Absensi Pegawai').id,
      byName(prisma.subMenuAdmin.items, 'Pembayaran').id,
    ]).toEqual(before.ids);
    expect([
      byName(prisma.menu.items, 'Dashboard').created_at,
      byName(prisma.menuAdmin.items, 'Dashboard').created_at,
      byName(prisma.submenu.items, 'Absensi Pegawai').created_at,
      byName(prisma.subMenuAdmin.items, 'Pembayaran').created_at,
    ]).toEqual(before.createdAt);
    expect(tabIds(byName(prisma.menu.items, 'Dashboard').tab)).toHaveLength(2);
    expect(
      tabIds(byName(prisma.submenu.items, 'Absensi Pegawai').tab),
    ).toHaveLength(5);
  });

  it.each([
    {
      seedName: 'menu.seed.ts',
      prepare: (prisma: MemoryPrisma) => prisma.tab.items.splice(0),
      run: (prisma: MemoryPrisma) => menuSeed(prisma.asPrisma()),
    },
    {
      seedName: 'menuAdmin.seed.ts',
      prepare: (prisma: MemoryPrisma) => prisma.tabAdmin.items.splice(0),
      run: (prisma: MemoryPrisma) => menuAdminSeed(prisma.asPrisma()),
    },
    {
      seedName: 'subMenu.seed.ts',
      prepare: (prisma: MemoryPrisma) => {
        prisma.tab.items.splice(0);
        prisma.menu.items = [
          { id: 42, name: 'Absensi' },
          { id: 710, name: 'Pengaturan' },
        ];
      },
      run: (prisma: MemoryPrisma) => subMenuSeed(prisma.asPrisma()),
    },
    {
      seedName: 'subMenuAdmin.seed.ts',
      prepare: (prisma: MemoryPrisma) => {
        prisma.tabAdmin.items.splice(0);
        prisma.menuAdmin.items = [
          { id: 901, name: 'Manajemen Sekolah' },
          { id: 42, name: 'Pengaturan' },
        ];
      },
      run: (prisma: MemoryPrisma) => subMenuAdminSeed(prisma.asPrisma()),
    },
  ])(
    '$seedName menolak semua tab kosong sebelum write',
    async ({ seedName, prepare, run }) => {
      const prisma = createPrisma();
      prepare(prisma);

      await expect(run(prisma)).rejects.toThrow(
        new RegExp(`${seedName.replace('.', '\\.')}.*tidak ditemukan`),
      );
      expect(writes(prisma)).toBe(0);
    },
  );

  it.each([
    {
      seedName: 'menu.seed.ts',
      path: 'pembayaran_spp',
      prepare: (prisma: MemoryPrisma) => {
        prisma.tab.items = prisma.tab.items.filter(
          (tab) => tab.path !== 'pembayaran_spp',
        );
      },
      run: (prisma: MemoryPrisma) => menuSeed(prisma.asPrisma()),
      prerequisite: 'tabSeed',
    },
    {
      seedName: 'menuAdmin.seed.ts',
      path: 'statistik_sekolah',
      prepare: (prisma: MemoryPrisma) => {
        prisma.tabAdmin.items = prisma.tabAdmin.items.filter(
          (tab) => tab.path !== 'statistik_sekolah',
        );
      },
      run: (prisma: MemoryPrisma) => menuAdminSeed(prisma.asPrisma()),
      prerequisite: 'tabAdminSeed',
    },
    {
      seedName: 'subMenu.seed.ts',
      path: 'sistem_log',
      prepare: (prisma: MemoryPrisma) => {
        prisma.tab.items = prisma.tab.items.filter(
          (tab) => tab.path !== 'sistem_log',
        );
        prisma.menu.items = [
          { id: 901, name: 'Absensi' },
          { id: 42, name: 'Pegawai' },
          { id: 710, name: 'Siswa' },
          { id: 1_001, name: 'Publik' },
          { id: 1_002, name: 'Laporan' },
          { id: 1_003, name: 'Pengaturan' },
        ];
      },
      run: (prisma: MemoryPrisma) => subMenuSeed(prisma.asPrisma()),
      prerequisite: 'tabSeed',
    },
    {
      seedName: 'subMenuAdmin.seed.ts',
      path: 'riwayat_pembayaran_fee_broker',
      prepare: (prisma: MemoryPrisma) => {
        prisma.tabAdmin.items = prisma.tabAdmin.items.filter(
          (tab) => tab.path !== 'riwayat_pembayaran_fee_broker',
        );
        prisma.menuAdmin.items = [
          { id: 710, name: 'Manajemen Sekolah' },
          { id: 42, name: 'Manajemen Keuangan' },
          { id: 901, name: 'Pengaturan' },
        ];
      },
      run: (prisma: MemoryPrisma) => subMenuAdminSeed(prisma.asPrisma()),
      prerequisite: 'tabAdminSeed',
    },
  ])(
    '$seedName memvalidasi $path yang hilang, termasuk kebutuhan entri terakhir, sebelum write',
    async ({ seedName, path, prepare, run, prerequisite }) => {
      const prisma = createPrisma();
      prepare(prisma);

      await expect(run(prisma)).rejects.toThrow(
        new RegExp(`${seedName.replace('.', '\\.')}.*${path}.*${prerequisite}`),
      );
      expect(writes(prisma)).toBe(0);
    },
  );

  it.each([
    {
      seedName: 'subMenu.seed.ts',
      prepare: (prisma: MemoryPrisma) => {
        prisma.menu.items = [
          { id: 901, name: 'Absensi' },
          { id: 42, name: 'Pegawai' },
          { id: 710, name: 'Siswa' },
          { id: 1_001, name: 'Publik' },
          { id: 1_002, name: 'Laporan' },
        ];
      },
      run: (prisma: MemoryPrisma) => subMenuSeed(prisma.asPrisma()),
      missingName: 'Pengaturan',
      prerequisite: 'menuSeed',
    },
    {
      seedName: 'subMenuAdmin.seed.ts',
      prepare: (prisma: MemoryPrisma) => {
        prisma.menuAdmin.items = [
          { id: 710, name: 'Manajemen Sekolah' },
          { id: 42, name: 'Manajemen Keuangan' },
        ];
      },
      run: (prisma: MemoryPrisma) => subMenuAdminSeed(prisma.asPrisma()),
      missingName: 'Pengaturan',
      prerequisite: 'menuAdminSeed',
    },
  ])(
    '$seedName menolak menu induk $missingName yang hilang sebelum write',
    async ({ seedName, prepare, run, missingName, prerequisite }) => {
      const prisma = createPrisma();
      prepare(prisma);

      await expect(run(prisma)).rejects.toThrow(
        new RegExp(
          `${seedName.replace('.', '\\.')}.*${missingName}.*${prerequisite}`,
        ),
      );
      expect(writes(prisma)).toBe(0);
    },
  );

  it.each([
    {
      label: 'path tab ganda',
      prepare: (prisma: MemoryPrisma) => {
        prisma.tab.items.push({ id: 9_999, path: 'pembayaran_spp' });
      },
      run: (prisma: MemoryPrisma) => menuSeed(prisma.asPrisma()),
      seedName: 'menu.seed.ts',
      reference: 'pembayaran_spp',
    },
    {
      label: 'nama menu sekolah ganda',
      prepare: (prisma: MemoryPrisma) => {
        prisma.menu.items = [
          { id: 901, name: 'Absensi' },
          { id: 42, name: 'Absensi' },
          { id: 710, name: 'Pegawai' },
          { id: 1_001, name: 'Siswa' },
          { id: 1_002, name: 'Publik' },
          { id: 1_003, name: 'Laporan' },
          { id: 1_004, name: 'Pengaturan' },
        ];
      },
      run: (prisma: MemoryPrisma) => subMenuSeed(prisma.asPrisma()),
      seedName: 'subMenu.seed.ts',
      reference: 'Absensi',
    },
    {
      label: 'nama menu admin ganda',
      prepare: (prisma: MemoryPrisma) => {
        prisma.menuAdmin.items = [
          { id: 901, name: 'Dashboard' },
          { id: 42, name: 'Dashboard' },
        ];
      },
      run: (prisma: MemoryPrisma) => menuAdminSeed(prisma.asPrisma()),
      seedName: 'menuAdmin.seed.ts',
      reference: 'Dashboard',
    },
    {
      label: 'identitas submenu sekolah ganda',
      prepare: (prisma: MemoryPrisma) => {
        prisma.menu.items = [
          { id: 901, name: 'Absensi' },
          { id: 42, name: 'Pegawai' },
          { id: 710, name: 'Siswa' },
          { id: 1_001, name: 'Publik' },
          { id: 1_002, name: 'Laporan' },
          { id: 1_003, name: 'Pengaturan' },
        ];
        prisma.submenu.items = [
          { id: 5_001, menu_id: 901, name: 'Absensi Pegawai' },
          { id: 5_002, menu_id: 901, name: 'Absensi Pegawai' },
        ];
      },
      run: (prisma: MemoryPrisma) => subMenuSeed(prisma.asPrisma()),
      seedName: 'subMenu.seed.ts',
      reference: 'Absensi Pegawai',
    },
    {
      label: 'identitas submenu admin ganda',
      prepare: (prisma: MemoryPrisma) => {
        prisma.menuAdmin.items = [
          { id: 710, name: 'Manajemen Sekolah' },
          { id: 42, name: 'Manajemen Keuangan' },
          { id: 901, name: 'Pengaturan' },
        ];
        prisma.subMenuAdmin.items = [
          { id: 6_001, menu_id: 710, name: 'Sekolah' },
          { id: 6_002, menu_id: 710, name: 'Sekolah' },
        ];
      },
      run: (prisma: MemoryPrisma) => subMenuAdminSeed(prisma.asPrisma()),
      seedName: 'subMenuAdmin.seed.ts',
      reference: 'Sekolah',
    },
  ])(
    '$seedName menolak $label sebelum write',
    async ({ prepare, run, seedName, reference }) => {
      const prisma = createPrisma();
      prepare(prisma);

      await expect(run(prisma)).rejects.toThrow(
        new RegExp(`${seedName.replace('.', '\\.')}.*${reference}.*ambigu`),
      );
      expect(writes(prisma)).toBe(0);
    },
  );
});
