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
      primary_color: '#1a56db',
      secondary_color: '#7e3af2',
      alamat: 'Jl. Prof. A. Majid Ibrahim I No.7, Blang Pidie',
      kabupaten_kota: 'Aceh Barat Daya',
      latitude: 3.6042084,
      longitude: 96.9552866,
      attendance_radius: 100,
      facebook_url: 'https://facebook.com/sman9abdya',
      instagram_url: 'https://instagram.com/sman9.abdya',
      youtube_url: 'https://youtube.com/@sman9abdya',
      twitter_url: 'https://twitter.com/sman9abdya',
      tiktok_url: 'https://tiktok.com/@sman9abdya',
      whatsapp_number: '628123456789',
      operational_hours: 'Senin - Jumat, 07:30 - 16:00 WIB',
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
        },
        contact: {
          address: 'Jl. Nasional Blangpidie - Tapaktuan, Susoh, Abdya',
          phone: '(0659) 123-4567',
          email: 'info@sman9abdya.sch.id',
          hours: 'Senin-Jumat, 07.30-16.00 WIB',
        },
        visi_misi: {
          visi: 'Terwujudnya insan pendidikan yang Unggul dalam Prestasi, Berkarakter Islami, Menguasai IPTEK, dan Berwawasan Lingkungan.',
          misi: [
            'Meningkatkan mutu pendidikan yang berorientasi pada pencapaian prestasi akademik dan non-akademik.',
            'Menanamkan nilai-nilai religius dan karakter mulia melalui pembiasaan dan keteladanan.',
            'Mengembangkan kemahiran dalam bidang ilmu pengetahuan dan teknologi informasi.',
            'Mewujudkan sekolah yang bersih, sehat, rindang, dan ramah lingkungan.',
            'Menjalin kemitraan yang harmonis antara sekolah, orang tua, dan masyarakat.'
          ],
          tujuan: [
            'Menghasilkan lulusan yang cerdas, kompetitif, dan memiliki daya saing tinggi.',
            'Membentuk pribadi yang jujur, disiplin, bertanggung jawab, dan berjiwa sosial.',
            'Meningkatkan keterampilan siswa dalam penggunaan perangkat teknologi digital.',
            'Menciptakan ekosistem sekolah yang nyaman untuk proses belajar mengajar.'
          ]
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
            desc: 'Diraih oleh ananda Ahmad dari kelas XI MIPA 1 dalam ajang Olimpiade Sains Nasional 2024.',
            year: '2024',
          },
          {
            icon: '🥈',
            title: 'Juara 2 Lomba Debat Bahasa Inggris Provinsi',
            desc: 'Tim debat SMAN 9 Abdya berhasil meraih posisi runner up di tingkat Provinsi Aceh.',
            year: '2023',
          },
          {
            icon: '🥉',
            title: 'Juara 3 Futsal Cup Pelajar Se-Aceh',
            desc: 'Tim Futsal SMAN 9 Abdya berhasil membawa pulang piala perunggu dalam turnamen tahunan.',
            year: '2024',
          },
          {
            icon: '🎖️',
            title: 'Penghargaan Sekolah Adiwiyata Nasional',
            desc: 'SMAN 9 Abdya dinobatkan sebagai sekolah berbudaya lingkungan oleh Kementerian LHK.',
            year: '2023',
          },
          {
            icon: '🏆',
            title: 'Juara Umum Lomba Pramuka Penegak',
            desc: 'Menyabet 5 kategori juara sekaligus dalam perkemahan bakti tingkat daerah.',
            year: '2024',
          },
          {
            icon: '🎨',
            title: 'Juara 1 FLS2N Seni Lukis Tingkat Provinsi',
            desc: 'Karya seni yang mengangkat kearifan lokal berhasil memukau juri tingkat provinsi.',
            year: '2024',
          },
          {
            icon: '🎤',
            title: 'Juara 2 Vokal Solo Putra FLS2N',
            desc: 'Penampilan memukau dalam membawakan lagu wajib dan pilihan.',
            year: '2023',
          },
          {
            icon: '📚',
            title: 'Juara 1 Lomba Karya Tulis Ilmiah Remaja',
            desc: 'Inovasi pengolahan limbah menjadi energi alternatif terbarukan.',
            year: '2024',
          },
          {
            icon: '💻',
            title: 'Juara 3 Olimpiade IT & Pemrograman',
            desc: 'Berhasil membuat aplikasi manajemen perpustakaan yang efisien.',
            year: '2024',
          },
          {
            icon: '🥋',
            title: 'Medali Emas Kejurda Karate Pelajar',
            desc: 'Dominasi di kelas Kumite -60kg putra tingkat daerah.',
            year: '2023',
          },
          {
            icon: '🏃',
            title: 'Juara 1 Atletik Lari 100m O2SN',
            desc: 'Memecahkan rekor waktu tercepat dalam sejarah O2SN tingkat kabupaten.',
            year: '2024',
          },
          {
            icon: '♟️',
            title: 'Juara 2 Catur Cepat Pelajar',
            desc: 'Strategi gemilang membawa sekolah ke babak final.',
            year: '2023',
          },
          {
            icon: '🎭',
            title: 'Juara Harapan 1 Teater Tradisional',
            desc: 'Pementasan yang membangkitkan semangat budaya lokal.',
            year: '2024',
          },
          {
            icon: '🏐',
            title: 'Juara 2 Turnamen Voli Antar SMA',
            desc: 'Kerja sama tim yang solid membawa tim voli ke partai puncak.',
            year: '2023',
          },
          {
            icon: '🏹',
            title: 'Juara 1 Panahan Tradisional Aceh',
            desc: 'Ketepatan bidikan membawa medali emas pertama di cabang panahan.',
            year: '2024',
          },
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
      primary_color: '#10b981',
      secondary_color: '#3b82f6',
      alamat:
        'Jl. Nasional Blangpidie - Tapaktuan, Kec. Susoh, Kab. Aceh Barat Daya, Aceh',
      kabupaten_kota: 'Aceh Barat Daya',
      latitude: 3.6042084,
      longitude: 96.9552866,
      attendance_radius: 100,
      facebook_url: 'https://facebook.com/sman9abdya',
      instagram_url: 'https://instagram.com/sman9.abdya',
      youtube_url: 'https://youtube.com/@sman9abdya',
      whatsapp_number: '628123456789',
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
      primary_color: '#1a56db',
      secondary_color: '#7e3af2',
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
      primary_color: '#e11d48',
      secondary_color: '#f59e0b',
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
      primary_color: '#2563eb',
      secondary_color: '#db2777',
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
      primary_color: '#059669',
      secondary_color: '#ea580c',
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
        facebook_url: (item as any).facebook_url,
        instagram_url: (item as any).instagram_url,
        youtube_url: (item as any).youtube_url,
        twitter_url: (item as any).twitter_url,
        tiktok_url: (item as any).tiktok_url,
        whatsapp_number: (item as any).whatsapp_number,
        operational_hours: (item as any).operational_hours,
        primary_color: (item as any).primary_color,
        secondary_color: (item as any).secondary_color,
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
        logo: item.logo ?? 'default.webp',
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
