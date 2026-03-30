import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

export default async function sekolahSeed(prisma: PrismaClient) {
  const password = await bcrypt.hash('admin', 10);

  const data = [
    {
      uuid: '550e8400-e29b-41d4-a716-446655440000',
      icon: 'sman9.ico',
      name: 'SMAN 1 Banda Aceh',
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
            'SMA Negeri 1 Banda Aceh hadir untuk mencetak lulusan berkarakter, terampil, dan siap bersaing di era global.',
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
            'SMA Negeri 1 Banda Aceh adalah sekolah unggulan di Banda Aceh yang berkomitmen mencetak lulusan berkualitas, berkarakter, dan siap menghadapi dunia kerja maupun pendidikan tinggi.',
            'Dengan tenaga pendidik profesional dan fasilitas modern, kami menciptakan lingkungan belajar yang kondusif agar setiap siswa dapat mengembangkan potensi terbaik mereka dan berkontribusi bagi masyarakat.',
          ],
        },
        testimonials: {
          section_title: 'Kata Mereka',
          section_desc:
            'Cerita nyata dari siswa dan orang tua yang telah mempercayakan pendidikan kepada SMAN 1 Banda Aceh.',
          data: [
            {
              name: 'Ibu Fitriani',
              role: 'Orang Tua Siswa Kelas XI',
              content:
                '"SMAN 1 Banda Aceh benar-benar mengubah cara pandang anak saya tentang pendidikan. Guru-gurunya sangat peduli dan lingkungannya sangat kondusif. Pilihan terbaik untuk putra-putri kita!"',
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
                '"Sebagai orang tua, saya sangat puas dengan pembinaan karakter di sekolah ini. Anak saya tumbuh jadi pribadi yang mandiri, disiplin, dan berprestasi. Terima kasih SMAN 1!"',
              img: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&q=80',
              dark: false,
            },
          ],
        },
        contact: {
          address: 'Jl. Prof. A. Majid Ibrahim I No.7, Banda Aceh',
          phone: '(0651) 21072',
          email: 'sman1bna@aceh.sch.id',
        },
        footer: {
          tagline:
            'Mencetak generasi unggul, berkarakter, dan berdaya saing tinggi untuk Aceh yang lebih maju.',
          copyright: '© 2025 SMAN 1 BANDA ACEH. HAK CIPTA DILINDUNGI.',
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
      uuid: '6ba7b810-9dad-11d1-80b4-00c04fd430c8',
      icon: 'icons.ico',
      name: 'SMAN 2 Banda Aceh',
      username: 'sman2bna',
      alamat: 'Jl. Teuku Umar No.477, Banda Aceh',
      description:
        'Sekolah negeri dengan lingkungan belajar modern dan fasilitas lengkap.',
    },
    {
      uuid: '6ba7b811-9dad-11d1-80b4-00c04fd430c8',
      icon: 'icons.ico',
      name: 'SMAN 3 Banda Aceh',
      username: 'sman3bna',
      alamat: 'Jl. Syiah Kuala No.1, Banda Aceh',
      description:
        'Menyediakan pendidikan berkualitas dengan pendekatan inovatif.',
    },
    {
      uuid: '6ba7b812-9dad-11d1-80b4-00c04fd430c8',
      icon: 'favicon.ico',
      name: 'SMA Lab School Unsyiah',
      username: 'labschool',
      alamat: 'Jl. Syamsuddin Mahmud No.2, Banda Aceh',
      description:
        'Sekolah laboratorium yang mengintegrasikan teknologi dan riset dalam pembelajaran.',
    },
    {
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
      update: {},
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
