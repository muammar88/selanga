import { Prisma, PrismaClient } from '@prisma/client';
import { indexUniqueReferences } from './seedReference';

export async function seedTabAdminNavigation(
  prisma: Prisma.TransactionClient,
): Promise<string[]> {
  const tabs = [
    {
      name: 'Ringkasan',
      icon: 'chart-bar',
      path: 'ringkasan',
      desc: 'Dashboard utama yang menampilkan ringkasan keseluruhan informasi aplikasi, statistik penting, dan navigasi menu utama.',
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      name: 'Statistik Sekolah',
      icon: 'chart-pie',
      path: 'statistik_sekolah',
      desc: 'Halaman yang menampilkan statistik dan analisis data terkait sekolah, termasuk grafik dan metrik performa.',
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      name: 'Daftar Sekolah',
      icon: 'building',
      path: 'daftar_sekolah',
      desc: 'Halaman untuk mengelola dan melihat daftar sekolah yang terdaftar dalam sistem.',
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      name: 'Riwayat Pembayaran Langganan',
      icon: 'money-bill',
      path: 'riwayat_pembayaran_langganan',
      desc: 'Halaman yang menampilkan riwayat pembayaran langganan sekolah dan status pembayaran terkini.',
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      name: 'Grup Pengguna',
      icon: 'users-group',
      path: 'grup_pengguna',
      desc: 'Halaman untuk mengelola grup akses pengguna platform.',
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      name: 'Pengguna',
      icon: 'users',
      path: 'pengguna',
      desc: 'Halaman untuk mengelola pengguna sistem, termasuk admin, guru, dan siswa.',
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      name: 'Backup & Restore',
      icon: 'cloud-arrow-up',
      path: 'backup_restore',
      desc: 'Halaman untuk melakukan backup data sistem dan restore dari backup yang tersimpan.',
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      name: 'Daftar Broker',
      icon: 'users',
      path: 'daftar_broker',
      desc: 'Halaman yang menampilkan daftar broker aplikasi.',
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      name: 'Riwayat Pembayaran Fee Broker',
      icon: 'receipt',
      path: 'riwayat_pembayaran_fee_broker',
      desc: 'Riwayat pencatatan pembayaran fee broker dan alokasinya.',
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      name: 'Broadcast',
      icon: 'speakerphone',
      path: 'broadcast',
      desc: 'Pesan dan pengumuman administrator platform untuk sekolah.',
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      name: 'System Log Sekolah',
      icon: 'list-search',
      path: 'system_log_sekolah',
      desc: 'Riwayat aktivitas sekolah lintas tenant untuk administrator platform.',
      created_at: new Date(),
      updated_at: new Date(),
    },
    {
      name: 'System Log Administrator',
      icon: 'logs',
      path: 'system_log_administrator',
      desc: 'Riwayat aktivitas administrator platform.',
      created_at: new Date(),
      updated_at: new Date(),
    },
  ];
  const paths = new Set(tabs.map((tab) => tab.path));
  const existing = await prisma.tabAdmin.findMany({
    where: { path: { in: [...paths] } },
    select: { id: true, path: true },
  });
  const byPath = indexUniqueReferences(
    existing,
    (tab) => tab.path,
    'tabAdmin.seed.ts',
    'path tab admin',
  );
  const missing = tabs.filter((tab) => !byPath.has(tab.path));
  if (missing.length > 0) await prisma.tabAdmin.createMany({ data: missing });
  return missing.map((tab) => tab.path);
}

export default async function tabAdminSeed(prisma: PrismaClient) {
  return prisma.$transaction(seedTabAdminNavigation, {
    isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
  });
}
