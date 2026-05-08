import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

const generateToken = () => crypto.randomBytes(32).toString('hex');

export default async function sekolahSeed(prisma: PrismaClient) {
  const password = await bcrypt.hash('admin123', 10);

  const data = [
    {
      site_id: 6,
      uuid: '550e8400-e29b-41d4-a716-446655440000',
      icon: 'sman9.ico',
      name: 'SMAN 9 ABDYA',
      username: 'admin',
      theme_path: 'sma9abdya',
      alamat: 'Jl. Prof. A. Majid Ibrahim I No.7, Blang Pidie',
      kabupaten_kota: 'Aceh Barat Daya',
      latitude: 3.6042084,
      longitude: 96.9552866,
      attendance_radius: 100,
      description:
        'Sekolah unggulan di Aceh Barat Daya dengan fokus pada prestasi akademik dan karakter siswa.',
      meta: {
        hero: {
          badge: 'Penerimaan Peserta Didik Baru 2025–2026 Dibuka',
          headline_prefix: 'Tempat',
          headline_accent: 'Generasi Unggul',
          headline_suffix: 'Ditempa.',
          subheadline:
            'SMAN 9 ABDYA hadir untuk mencetak lulusan berkarakter, terampil, dan siap bersaing di era global.',
          hero_image:
            'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1600&q=80',
          cta_primary: { label: 'Daftar Sekarang', url: '/login' },
          cta_secondary: {
            label: 'Pelajari Lebih Lanjut',
            url: '#tentang',
          },
        },
      },
    },
    {
      site_id: 4,
      uuid: '6ba7b810-9dad-11d1-80b4-00c04fd430c8',
      icon: 'icons.ico',
      name: 'SMAN 9 Aceh Barat Daya',
      username: 'sman9abdya',
      theme_path: 'sma9abdya',
      alamat:
        'Jl. Nasional Blangpidie - Tapaktuan, Kec. Susoh, Kab. Aceh Barat Daya, Aceh',
      kabupaten_kota: 'Aceh Barat Daya',
      latitude: 3.6042084,
      longitude: 96.9552866,
      attendance_radius: 100,
      description:
        'Sekolah menengah atas negeri di Kabupaten Aceh Barat Daya dengan lingkungan belajar yang mendukung proses pembelajaran dan pengembangan siswa.',
    },
    {
      site_id: 5,
      uuid: 'd3f1c7aa-5b4e-4d91-8f72-2a9e6c4b7f13',
      icon: 'icons.ico',
      name: 'SMAN 9 Aceh Barat Daya',
      username: 'sman9abdyato',
      theme_path: 'sma9abdya',
      alamat:
        'Jl. Nasional Blangpidie - Tapaktuan, Kec. Susoh, Kab. Aceh Barat Daya, Aceh',
      kabupaten_kota: 'Aceh Barat Daya',
      latitude: 3.6042084,
      longitude: 96.9552866,
      attendance_radius: 100,
      description:
        'Sekolah menengah atas negeri di Kabupaten Aceh Barat Daya dengan lingkungan belajar yang mendukung proses pembelajaran dan pengembangan siswa.',
    },
    {
      site_id: 7,
      uuid: '6ba7b811-9dad-11d1-80b4-00c04fd430c8',
      icon: 'icons.ico',
      name: 'SMAN 3 Banda Aceh',
      username: 'sman3bna',
      alamat: 'Jl. Syiah Kuala No.1, Banda Aceh',
      kabupaten_kota: 'Banda Aceh',
      latitude: 5.5612,
      longitude: 95.3344,
      attendance_radius: 100,
      description:
        'Menyediakan pendidikan berkualitas dengan pendekatan inovatif.',
    },
    {
      site_id: 8,
      uuid: '6ba7b812-9dad-11d1-80b4-00c04fd430c8',
      icon: 'favicon.ico',
      name: 'SMA Lab School Unsyiah',
      username: 'labschool',
      alamat: 'Jl. Syamsuddin Mahmud No.2, Banda Aceh',
      kabupaten_kota: 'Banda Aceh',
      latitude: 5.5702,
      longitude: 95.3694,
      attendance_radius: 100,
      description:
        'Sekolah laboratorium yang mengintegrasikan teknologi dan riset dalam pembelajaran.',
    },
    {
      site_id: 9,
      uuid: '6ba7b813-9dad-11d1-80b4-00c04fd430c8',
      icon: 'favicon.ico',
      name: 'SMAN 10 Fajar Harapan',
      username: 'sman10fh',
      alamat: 'Jl. Fajar Harapan, Banda Aceh',
      kabupaten_kota: 'Banda Aceh',
      latitude: 5.5262,
      longitude: 95.3214,
      attendance_radius: 100,
      description:
        'Sekolah berbasis nilai islami dengan fokus pada pembentukan karakter siswa.',
    },
  ];

  for (const item of data) {
    await prisma.sekolah.upsert({
      where: {
        username: item.username,
      },

      update: {
        ...(item.meta ? { meta: item.meta } : {}),
        latitude: item.latitude,
        longitude: item.longitude,
        attendance_radius: item.attendance_radius,
        kabupaten_kota: item.kabupaten_kota,
        telegram_bot_token: null,
        telegram_chat_id: null,
        jwt_secret_sekolah: generateToken(),
        jwt_secret_expires_sekolah: '1d',
        jwt_refresh_secret_sekolah: generateToken(),
        jwt_refresh_secret_expires_sekolah: '7d',
      },

      create: {
        ...item,
        password,
        logo: 'default.webp',
        subscription_start_at: new Date(),
        subscription_end_at: new Date(
          new Date().setFullYear(new Date().getFullYear() + 1),
        ),
        jwt_secret_sekolah: generateToken(),
        jwt_secret_expires_sekolah: '1d',
        jwt_refresh_secret_sekolah: generateToken(),
        jwt_refresh_secret_expires_sekolah: '7d',
        telegram_bot_token: null,
        telegram_chat_id: null,
        theme_path: item.theme_path ?? 'default',
        created_at: new Date(),
        updated_at: new Date(),
      },
    });
  }
}
