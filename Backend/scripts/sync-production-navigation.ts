import { PrismaClient } from '@prisma/client';
import menuSeed from '../seeds/menu.seed';
import subMenuSeed from '../seeds/subMenu.seed';

// Only navigation metadata is synchronized. Never run the full demo-data seed
// against production (it also creates users, pupils, and example records).
const prisma = new PrismaClient();

async function main() {
  await prisma.$transaction(
    async (tx) => {
      for (const [path, name, desc] of [
        [
          'jenis_absensi_umum',
          'Jenis Absensi Umum',
          'Halaman pengelolaan kategori kegiatan absensi umum sekolah.',
        ],
        [
          'jadwal_absensi_umum',
          'Jadwal Absensi Umum',
          'Halaman pengelolaan jadwal kegiatan absensi umum mingguan sekolah.',
        ],
        [
          'riwayat_absensi_mata_pelajaran',
          'Riwayat Absensi Mata Pelajaran',
          'Halaman riwayat absensi siswa per mata pelajaran.',
        ],
      ]) {
        const existing = await tx.tab.findMany({ where: { path } });
        if (existing.length > 1)
          throw new Error(`Duplicate navigation path: ${path}`);
        const data = { path, name, desc, icon: 'list-details' };
        if (existing.length === 0) await tx.tab.create({ data });
        else await tx.tab.update({ where: { id: existing[0].id }, data });
      }

      const academic = await tx.submenu.findMany({
        where: { path: { in: ['daftar_mata_pelajaran', 'akademik'] } },
      });
      if (academic.length > 1) throw new Error('Ambiguous academic submenu');
      if (academic.length === 1) {
        await tx.submenu.update({
          where: { id: academic[0].id },
          data: { name: 'Akademik', path: 'akademik', icon: 'books' },
        });
      }

      // These existing seeds use only model delegates, so all their writes remain
      // inside this transaction; business records and account credentials are untouched.
      await menuSeed(tx as PrismaClient);
      await subMenuSeed(tx as PrismaClient);

      // Moving an existing destination must not remove access from groups that
      // could already open the general/subject attendance area. Only propagate
      // equivalent access; no new role or permission is created.
      const attendanceSubmenus = await tx.submenu.findMany({
        where: {
          path: { in: ['absensi_siswa', 'absensi_mata_pelajaran'] },
        },
        select: { id: true, path: true },
      });
      const attendanceTabs = await tx.tab.findMany({
        where: {
          path: {
            in: ['riwayat_absensi_siswa', 'riwayat_absensi_mata_pelajaran'],
          },
        },
        select: { id: true, path: true },
      });
      const oldSubmenuId = attendanceSubmenus.find(
        (item) => item.path === 'absensi_siswa',
      )?.id;
      const newSubmenuId = attendanceSubmenus.find(
        (item) => item.path === 'absensi_mata_pelajaran',
      )?.id;
      const oldTabId = attendanceTabs.find(
        (item) => item.path === 'riwayat_absensi_siswa',
      )?.id;
      const newTabId = attendanceTabs.find(
        (item) => item.path === 'riwayat_absensi_mata_pelajaran',
      )?.id;

      if (oldSubmenuId && newSubmenuId && oldTabId && newTabId) {
        const grants = [
          { model: tx.groupSekolah, rows: await tx.groupSekolah.findMany() },
          { model: tx.userSekolah, rows: await tx.userSekolah.findMany() },
        ];
        for (const { model, rows } of grants) {
          for (const row of rows) {
            const access = row.access as {
              submenus?: unknown;
              tabs?: unknown;
            } | null;
            if (!access) continue;
            const submenus = Array.isArray(access.submenus)
              ? access.submenus.map(Number)
              : [];
            const tabs = Array.isArray(access.tabs)
              ? access.tabs.map(Number)
              : [];
            if (!submenus.includes(oldSubmenuId) || !tabs.includes(oldTabId)) {
              continue;
            }
            const nextAccess = {
              ...access,
              submenus: submenus.includes(newSubmenuId)
                ? submenus
                : [...submenus, newSubmenuId],
              tabs: tabs.includes(newTabId) ? tabs : [...tabs, newTabId],
            };
            await (
              model as { update: (args: unknown) => Promise<unknown> }
            ).update({
              where: { id: row.id },
              data: { access: nextAccess },
            });
          }
        }
      }
    },
    { timeout: 30000 },
  );
  console.log(
    'Production navigation synchronized without full database seeding.',
  );
}

main()
  .catch((error: unknown) => {
    console.error(
      'Navigation synchronization failed; transaction rolled back.',
    );
    console.error(
      error instanceof Error ? error.message : 'Unknown navigation error',
    );
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
