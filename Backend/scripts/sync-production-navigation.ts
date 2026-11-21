import { PrismaClient } from '@prisma/client';
import menuSeed from '../seeds/menu.seed';
import subMenuSeed from '../seeds/subMenu.seed';

// Only navigation metadata is synchronized. Never run the full demo-data seed
// against production (it also creates users, pupils, and example records).
const prisma = new PrismaClient();

async function main() {
  await prisma.$transaction(async (tx) => {
    for (const [path, name, desc] of [
      ['jenis_absensi_umum', 'Jenis Absensi Umum', 'Halaman pengelolaan kategori kegiatan absensi umum sekolah.'],
      ['jadwal_absensi_umum', 'Jadwal Absensi Umum', 'Halaman pengelolaan jadwal kegiatan absensi umum mingguan sekolah.'],
      ['riwayat_absensi_mata_pelajaran', 'Riwayat Absensi Mata Pelajaran', 'Halaman riwayat absensi siswa per mata pelajaran.'],
    ]) {
      const existing = await tx.tab.findMany({ where: { path } });
      if (existing.length > 1) throw new Error(`Duplicate navigation path: ${path}`);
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
  }, { timeout: 30000 });
  console.log('Production navigation synchronized without full database seeding.');
}

main().catch((error: unknown) => {
  console.error('Navigation synchronization failed; transaction rolled back.');
  console.error(error instanceof Error ? error.message : 'Unknown navigation error');
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
