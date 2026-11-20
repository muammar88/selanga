import { PrismaClient } from '@prisma/client';

export default async function tabAdminSeed(prisma: PrismaClient) {
  await prisma.tabAdmin.createMany({
    data: [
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
        name: 'Pengguna',
        icon: 'users',
        path: 'pengguna',
        desc: 'Halaman untuk mengelola pengguna sistem, termasuk admin, guru, dan siswa.',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Role & Permission',
        icon: 'shield',
        path: 'role_permission',
        desc: 'Halaman untuk mengatur peran (role) dan izin (permission) pengguna dalam sistem.',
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
    ],
    skipDuplicates: true,
  });
}
