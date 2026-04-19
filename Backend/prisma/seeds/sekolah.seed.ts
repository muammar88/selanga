import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

export default async function sekolahSeed(prisma: PrismaClient) {
  const password = await bcrypt.hash('admin', 10);

  const data = [
    {
      site_id: 8,
      uuid: '550e8400-e29b-41d4-a716-446655440000',
      icon: 'sman9.ico',
      name: 'SMAN 9 ABDYA',
      username: 'admin',
      alamat: 'Jl. Prof. A. Majid Ibrahim I No.7, Banda Aceh',
      description:
        'Sekolah unggulan di Banda Aceh dengan fokus pada prestasi akademik dan karakter siswa.',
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
          cta_secondary: { label: 'Pelajari Lebih Lanjut', url: '#tentang' },
        },
        stats: [
          { value: '95%', label: 'Lulusan' },
          { value: '80+', label: 'Pendidik' },
          { value: '20th', label: 'Berkarya' },
        ],
        about: {
          headline: 'Berdiri & Mengabdi untuk Aceh',
          paragraphs: [
            'SMAN 9 ABDYA adalah sekolah unggulan di Banda Aceh yang berkomitmen mencetak lulusan berkualitas, berkarakter, dan siap menghadapi dunia kerja maupun pendidikan tinggi.',
            'Dengan tenaga pendidik profesional dan fasilitas modern, kami menciptakan lingkungan belajar yang kondusif agar setiap siswa dapat mengembangkan potensi terbaik mereka dan berkontribusi bagi masyarakat.',
          ],
        },
        testimonials: {
          section_title: 'Kata Mereka',
          section_desc:
            'Cerita nyata dari siswa dan orang tua yang telah mempercayakan pendidikan kepada SMAN 9 ABDYA.',
          data: [
            {
              name: 'Ibu Fitriani',
              role: 'Orang Tua Siswa Kelas XI',
              content:
                '"SMAN 9 ABDYA benar-benar mengubah cara pandang anak saya tentang pendidikan. Guru-gurunya sangat peduli dan lingkungannya sangat kondusif. Pilihan terbaik untuk putra-putri kita!"',
              img: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&q=80',
              dark: true,
            },
            {
              name: 'Rizky Pratama',
              role: 'Alumni, Lulus 2024',
              content:
                '"Di sini saya belajar bukan hanya teori, tapi diajarkan cara berpikir kritis. Setelah lulus saya berhasil masuk ke perguruan tinggi negeri terbaik berkat bimbingan dari para guru!"',
              img: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&q=80',
              dark: false,
            },
            {
              name: 'Bapak Hendra',
              role: 'Orang Tua Siswa Kelas X',
              content:
                '"Sebagai orang tua, saya sangat puas dengan pembinaan karakter di sekolah ini. Anak saya tumbuh jadi pribadi yang mandiri, disiplin, dan berprestasi. Terima kasih SMAN 9!"',
              img: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&q=80',
              dark: false,
            },
          ],
        },
        contact: {
          address: 'Jl. Prof. A. Majid Ibrahim I No.7, Banda Aceh',
          phone: '(0651) 21072',
          email: 'sman9abdya@aceh.sch.id',
        },
        footer: {
          tagline:
            'Mencetak generasi unggul, berkarakter, dan berdaya saing tinggi untuk Aceh yang lebih maju.',
          copyright: '© 2025 SMAN 9 ABDYA. HAK CIPTA DILINDUNGI.',
          social: {
            facebook: '#',
            instagram: '#',
            youtube: '#',
          },
        },
        gurus: [
          {
            name: 'Ibu Sari Dewi, S.Pd',
            role: 'Bahasa Indonesia',
            img: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&q=80',
          },
          {
            name: 'Bapak Rudi Hartono, M.Pd',
            role: 'Matematika',
            img: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&q=80',
          },
          {
            name: 'Ibu Nurul Hasanah, S.Pd',
            role: 'Fisika',
            img: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=400&q=80',
          },
          {
            name: 'Bapak Faisal Maulana, S.Kom',
            role: 'Teknologi Informasi',
            img: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=400&q=80',
          },
        ],
        facilities: [
          {
            name: 'Perpustakaan',
            img: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=600&q=80',
            span: 'col-span-2 lg:col-span-1 row-span-2',
          },
          {
            name: 'Gedung Sekolah',
            img: 'https://images.unsplash.com/photo-1562774053-701939374585?w=500&q=80',
            span: '',
          },
          {
            name: 'Ruang Kelas',
            img: 'https://images.unsplash.com/photo-1588072432836-e10032774350?w=500&q=80',
            span: '',
          },
          {
            name: 'Lapangan Olahraga',
            img: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=500&q=80',
            span: '',
          },
          {
            name: 'Laboratorium Komputer',
            img: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?w=500&q=80',
            span: '',
          },
        ],
      },
    },
    {
      site_id: 9,
      uuid: '6ba7b810-9dad-11d1-80b4-00c04fd430c8',
      icon: 'icons.ico',
      name: 'SMAN 2 Banda Aceh',
      username: 'sman2bna',
      alamat: 'Jl. Teuku Umar No.477, Banda Aceh',
      description:
        'Sekolah negeri dengan lingkungan belajar modern dan fasilitas lengkap.',
      meta: {
        hero: {
          badge: 'Tahun Ajaran 2025/2026 — Pendaftaran Segera Dibuka',
          headline_prefix: 'Menempa',
          headline_accent: 'Pemimpin Masa Depan',
          headline_suffix: 'Aceh.',
          subheadline:
            'SMAN 2 Banda Aceh berkomitmen mencetak lulusan yang cerdas, kreatif, dan siap memimpin bangsa.',
          hero_image:
            'https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1600&q=80',
          cta_primary: { label: 'Daftar Sekarang', url: '/login' },
          cta_secondary: { label: 'Lihat Program', url: '#tentang' },
        },
        stats: [
          { value: '92%', label: 'Kelulusan' },
          { value: '60+', label: 'Guru Tersertifikasi' },
          { value: '15+', label: 'Ekstrakurikuler' },
        ],
        about: {
          headline: 'Dedikasi Penuh untuk Banda Aceh',
          paragraphs: [
            'SMAN 2 Banda Aceh berdiri sejak 1965 dan konsisten menjadi pilihan keluarga Banda Aceh dalam mempercayakan pendidikan putra-putri mereka.',
            'Kami mengutamakan keseimbangan antara prestasi akademik, pengembangan karakter islami, dan aktivitas ekstrakurikuler yang membentuk pribadi seutuhnya.',
          ],
        },
        gurus: [
          {
            name: 'Bapak Arif Rahman, M.Pd',
            role: 'Kepala Sekolah',
            img: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&q=80',
          },
          {
            name: 'Ibu Dewi Kartika, S.Pd',
            role: 'Biologi',
            img: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&q=80',
          },
          {
            name: 'Bapak Hendra Putra, S.Kom',
            role: 'Informatika',
            img: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=400&q=80',
          },
        ],
        facilities: [
          {
            name: 'Aula Sekolah',
            img: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?w=600&q=80',
            span: 'col-span-2 row-span-2',
          },
          {
            name: 'Lab Sains',
            img: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=500&q=80',
            span: '',
          },
          {
            name: 'Lapangan Basket',
            img: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=500&q=80',
            span: '',
          },
        ],
        testimonials: {
          section_title: 'Kata Mereka',
          section_desc:
            'Pengalaman nyata dari keluarga besar SMAN 2 Banda Aceh.',
          data: [
            {
              name: 'Ibu Rahma Yanti',
              role: 'Orang Tua Siswa',
              content:
                '"Guru-gurunya sangat profesional dan perhatian dengan perkembangan setiap siswa. Anak saya sangat nyaman belajar di sini."',
              img: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&q=80',
              dark: true,
            },
            {
              name: 'Fadhil Akbar',
              role: 'Alumni 2023',
              content:
                '"SMAN 2 membentuk karakter saya menjadi lebih baik. Program ekstrakurikulernya sangat mendukung pengembangan bakat."',
              img: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&q=80',
              dark: false,
            },
          ],
        },
        contact: {
          address: 'Jl. Teuku Umar No.477, Banda Aceh',
          phone: '(0651) 22073',
          email: 'sman2bna@aceh.sch.id',
        },
        footer: {
          tagline:
            'Bersama SMAN 2, meraih prestasi setinggi langit untuk masa depan Aceh.',
          copyright: '© 2025 SMAN 2 BANDA ACEH. HAK CIPTA DILINDUNGI.',
          social: {
            facebook: 'https://facebook.com/sman2bna',
            instagram: 'https://instagram.com/sman2bna',
            youtube: '#',
          },
        },
        // contoh custom_fields: data sekolah-spesifik yang tidak ada di schema utama
        custom_fields: {
          akreditasi: 'A',
          kepala_sekolah: 'Drs. Arif Rahman, M.Pd',
          npsn: '10100002',
          tahun_berdiri: '1965',
        },
      },
    },
    {
      site_id: 10,
      uuid: '6ba7b811-9dad-11d1-80b4-00c04fd430c8',
      icon: 'icons.ico',
      name: 'SMAN 3 Banda Aceh',
      username: 'sman3bna',
      alamat: 'Jl. Syiah Kuala No.1, Banda Aceh',
      description:
        'Menyediakan pendidikan berkualitas dengan pendekatan inovatif.',
      meta: {
        hero: {
          badge: 'Sekolah Berprestasi Terbaik Aceh 2024',
          headline_prefix: 'Inovasi',
          headline_accent: 'Tanpa Batas',
          headline_suffix: 'di SMAN 3.',
          subheadline:
            'SMAN 3 hadir dengan metode pembelajaran inovatif yang mempersiapkan siswa menghadapi era digital.',
          hero_image:
            'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1600&q=80',
          cta_primary: { label: 'Mulai Perjalanan', url: '/login' },
          cta_secondary: { label: 'Tentang Kami', url: '#tentang' },
        },
        stats: [
          { value: '98%', label: 'Kelulusan' },
          { value: '45+', label: 'Penghargaan' },
          { value: '1.200+', label: 'Siswa Aktif' },
        ],
        about: {
          headline: 'Inovasi adalah DNA Kami',
          paragraphs: [
            'SMAN 3 Banda Aceh dikenal sebagai sekolah yang terus berinovasi. Kami menerapkan kurikulum berbasis proyek dan teknologi agar siswa selalu relevan dengan kebutuhan zaman.',
          ],
        },
        contact: {
          address: 'Jl. Syiah Kuala No.1, Banda Aceh',
          phone: '(0651) 23074',
          email: 'sman3bna@aceh.sch.id',
        },
        footer: {
          tagline: 'Inovasi hari ini, prestasi masa depan.',
          copyright: '© 2025 SMAN 3 BANDA ACEH.',
          social: {
            instagram: 'https://instagram.com/sman3bna',
          },
        },
        // custom_fields: demo data visi misi yang bisa tampil di halaman profil
        custom_fields: {
          visi: 'Menjadi sekolah unggul berbasis teknologi dan karakter islami',
          misi: 'Menyelenggarakan pembelajaran inovatif yang menyenangkan dan bermakna',
          akreditasi: 'A',
          npsn: '10100003',
          kepala_sekolah: 'Dr. Zulkifli, M.Pd',
        },
      },
    },
    {
      site_id: 11,
      uuid: '6ba7b812-9dad-11d1-80b4-00c04fd430c8',
      icon: 'favicon.ico',
      name: 'SMA Lab School Unsyiah',
      username: 'labschool',
      alamat: 'Jl. Syamsuddin Mahmud No.2, Banda Aceh',
      description:
        'Sekolah laboratorium yang mengintegrasikan teknologi dan riset dalam pembelajaran.',
    },
    {
      site_id: 12,
      uuid: '6ba7b813-9dad-11d1-80b4-00c04fd430c8',
      icon: 'favicon.ico',
      name: 'SMAN 10 Fajar Harapan',
      username: 'sman10fh',
      alamat: 'Jl. Fajar Harapan, Banda Aceh',
      description:
        'Sekolah berbasis nilai islami dengan fokus pada pembentukan karakter siswa.',
    },
  ];

  for (const item of data) {
    await prisma.sekolah.upsert({
      where: { username: item.username },
      update: {
        ...(item.meta ? { meta: item.meta } : {}),
      },
      create: {
        ...item,
        password,
        logo: 'default.webp',
        subscription_start_at: new Date(),
        subscription_end_at: new Date(
          new Date().setFullYear(new Date().getFullYear() + 1),
        ),
        theme_path: 'default',
        created_at: new Date(),
        updated_at: new Date(),
      },
    });
  }
}
