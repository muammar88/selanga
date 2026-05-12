import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

const generateToken = () => crypto.randomBytes(32).toString('hex');

export default async function sekolahSeed(prisma: PrismaClient) {
  const password = await bcrypt.hash('admin123', 10);

  const data = [
    {
      site_id: 5,
      uuid: '550e8400-e29b-41d4-a716-446655440000',
      icon: 'sman9.ico',
      name: 'SMAN 9 ABDYA',
      logo: 'logo-1774686877916-643302403.webp', 
      tagline: 'Unggul - Berkarakter - Berprestasi',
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
          badge: 'Selamat Datang di Kampus Hijau',
          headline_prefix: 'Membangun',
          headline_accent: 'Prestasi & Karakter',
          headline_suffix: 'Bangsa.',
          subheadline:
            'SMAN 9 Aceh Barat Daya berkomitmen mencetak generasi unggul yang berakhlak mulia dan siap menghadapi tantangan masa depan.',
          hero_image:
            'https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fblog.pengajartekno.co.id%2Fwp-content%2Fuploads%2F2023%2F08%2Fgambar-sekolah-smp-4.jpg&f=1&nofb=1&ipt=e1344259a09ba27412321b0fe65f0d344563f7dec33b570c717fc379aa29cc1d',
          cta_primary: { label: 'PPDB 2025', url: '/login' },
          cta_secondary: { label: 'Profil Kami', url: '#about' },
        },
        contact: {
          address: 'Jl. Nasional Blangpidie - Tapaktuan, Susoh, Abdya',
          phone: '(0659) 123-4567',
          email: 'info@sman9abdya.sch.id',
          hours: 'Senin-Jumat, 07.30-16.00 WIB',
        },
        footer: {
          tagline: 'Unggul - Berkarakter - Berprestasi',
          copyright: 'SMAN 9 Abdya',
        },
        sosmed: [
          {
            name: 'Instagram',
            handle: '@sman9.abdya',
            url: 'https://instagram.com',
            icon: '📷',
            bgClass:
              'bg-[linear-gradient(135deg,#f09433,#e6683c,#dc2743,#cc2366,#bc1888)]',
            followers: '⬆ 2.5K Pengikut',
          },
          {
            name: 'Facebook',
            handle: 'SMAN 9 Abdya',
            url: 'https://facebook.com',
            icon: '👤',
            bgClass: 'bg-[#1877f2]',
            followers: '⬆ 1.2K Likes',
          },
          {
            name: 'YouTube',
            handle: 'SMAN 9 Abdya Official',
            url: 'https://youtube.com',
            icon: '▶',
            bgClass: 'bg-[#ff0000]',
            followers: '⬆ 1K Subs',
          },
        ],
        prestasi: [
          {
            icon: '🥇',
            title: 'Juara 1 OSN Matematika Tingkat Kabupaten',
            desc: 'Diraih oleh ananda Ahmad dari kelas XI MIPA 1.',
            year: '2024',
          },
          {
            icon: '🥈',
            title: 'Juara 2 Lomba Debat Bahasa Inggris Provinsi',
            desc: 'Tim debat SMAN 9 Abdya berhasil meraih posisi runner up.',
            year: '2023',
          },
          {
            icon: '🥉',
            title: 'Juara 3 Futsal Cup Pelajar Se-Aceh',
            desc: 'Tim Futsal SMAN 9 Abdya berhasil membawa pulang piala perunggu.',
            year: '2024',
          },
          {
            icon: '🎖️',
            title: 'Penghargaan Sekolah Adiwiyata Tingkat Nasional',
            desc: 'SMAN 9 Abdya dinobatkan sebagai sekolah berbudaya lingkungan.',
            year: '2023',
          },
        ],
        ekstrakurikuler: [
          { name: 'Pramuka', icon: '⛺' },
          { name: 'PMR (Palang Merah Remaja)', icon: '🏥' },
          { name: 'Paskibra', icon: '🇮🇩' },
          { name: 'Futsal', icon: '⚽' },
          { name: 'Seni Tari', icon: '💃' },
        ],
      },
    },
    {
      site_id: 4,
      uuid: '6ba7b810-9dad-11d1-80b4-00c04fd430c8',
      icon: 'sman9.ico',
      logo: 'logo-1774686877916-643302403.webp', 
      name: 'SMAN 9 Aceh Barat Daya',
      tagline: 'Membangun Prestasi & Karakter Bangsa',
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
      meta: {
        hero: {
          badge: 'Selamat Datang di Kampus Hijau',
          headline_prefix: 'Membangun',
          headline_accent: 'Prestasi & Karakter',
          headline_suffix: 'Bangsa.',
          subheadline:
            'SMAN 9 Aceh Barat Daya berkomitmen mencetak generasi unggul yang berakhlak mulia dan siap menghadapi tantangan masa depan.',
          hero_image:
            'https://external-content.duckduckgo.com/iu/?u=https%3A%2F%2Fblog.pengajartekno.co.id%2Fwp-content%2Fuploads%2F2023%2F08%2Fgambar-sekolah-smp-4.jpg&f=1&nofb=1&ipt=e1344259a09ba27412321b0fe65f0d344563f7dec33b570c717fc379aa29cc1d',
          cta_primary: { label: 'PPDB 2025', url: '/login' },
          cta_secondary: { label: 'Profil Kami', url: '#about' },
        },
        contact: {
          address: 'Jl. Nasional Blangpidie - Tapaktuan, Susoh, Abdya',
          phone: '(0659) 123-4567',
          email: 'info@sman9abdya.sch.id',
          hours: 'Senin-Jumat, 07.30-16.00 WIB',
        },
        footer: {
          tagline: 'Unggul - Berkarakter - Berprestasi',
          copyright: 'SMAN 9 Abdya',
        },
        sosmed: [
          {
            name: 'Instagram',
            handle: '@sman9.abdya',
            url: 'https://instagram.com',
            icon: '📷',
            bgClass:
              'bg-[linear-gradient(135deg,#f09433,#e6683c,#dc2743,#cc2366,#bc1888)]',
            followers: '⬆ 2.5K Pengikut',
          },
          {
            name: 'Facebook',
            handle: 'SMAN 9 Abdya',
            url: 'https://facebook.com',
            icon: '👤',
            bgClass: 'bg-[#1877f2]',
            followers: '⬆ 1.2K Likes',
          },
          {
            name: 'YouTube',
            handle: 'SMAN 9 Abdya Official',
            url: 'https://youtube.com',
            icon: '▶',
            bgClass: 'bg-[#ff0000]',
            followers: '⬆ 1K Subs',
          },
        ],
        prestasi: [
          {
            icon: '🥇',
            title: 'Juara 1 OSN Matematika Tingkat Kabupaten',
            desc: 'Diraih oleh ananda Ahmad dari kelas XI MIPA 1.',
            year: '2024',
          },
          {
            icon: '🥈',
            title: 'Juara 2 Lomba Debat Bahasa Inggris Provinsi',
            desc: 'Tim debat SMAN 9 Abdya berhasil meraih posisi runner up.',
            year: '2023',
          },
        ],
        ekstrakurikuler: [
          { name: 'Pramuka', icon: '⛺' },
          { name: 'PMR (Palang Merah Remaja)', icon: '🏥' },
          { name: 'Paskibra', icon: '🇮🇩' },
          { name: 'Futsal', icon: '⚽' },
          { name: 'Seni Tari', icon: '💃' },
        ],
      },
    },
    {
      site_id: 5,
      uuid: 'd3f1c7aa-5b4e-4d91-8f72-2a9e6c4b7f13',
      icon: 'icons.ico',
      name: 'SMAN 9 Aceh Barat Daya',
      logo: 'logo-1774686877916-643302403.webp', 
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
      tagline: 'Pendidikan Berkualitas, Karakter Unggul',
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
        logo: item.logo ??'default.webp',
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
  // Seeder for Pengumuman table (linked to sman9abdya)
  const pengumumanSeedData = [
    {
      username: 'sman9abdya',
      items: [
        {
          icon: '📢',
          title: 'Pendaftaran Peserta Didik Baru (PPDB) 2025/2026',
          content:
            'Pendaftaran gelombang pertama dibuka mulai 1 Juni 2025 melalui portal resmi sekolah.',
          date_label: '1 Juni 2025 - Penting',
          status: 'PUBLISHED' as const,
        },
        {
          icon: '📅',
          title: 'Jadwal Pengambilan Raport Semester Ganjil',
          content:
            'Pengambilan raport dilakukan oleh orang tua/wali murid di ruang kelas masing-masing.',
          date_label: '15 Des 2024',
          status: 'PUBLISHED' as const,
        },
        {
          icon: '🏆',
          title: 'Pengumuman Hasil Seleksi Olimpiade Sains',
          content:
            'Selamat kepada siswa yang lolos ke tingkat provinsi. Jadwal pembinaan dapat dilihat di papan pengumuman.',
          date_label: '10 Mei 2025',
          status: 'PUBLISHED' as const,
        },
      ],
    },
    {
      username: 'admin',
      items: [
        {
          icon: '📢',
          title: 'Penerimaan Peserta Didik Baru Tahun 2025/2026',
          content: 'Informasi lengkap PPDB tersedia di website resmi.',
          date_label: 'Juni 2025',
          status: 'PUBLISHED' as const,
        },
      ],
    },
  ];

  for (const sekolahPengumuman of pengumumanSeedData) {
    const sekolah = await prisma.sekolah.findUnique({
      where: { username: sekolahPengumuman.username },
    });
    if (!sekolah) continue;

    for (const item of sekolahPengumuman.items) {
      // Upsert by title to avoid duplicates
      const existing = await prisma.pengumuman.findFirst({
        where: { sekolah_id: sekolah.id, title: item.title },
      });
      if (!existing) {
        await prisma.pengumuman.create({
          data: { ...item, sekolah_id: sekolah.id },
        });
      }
    }
  }
}
