import { PrismaClient } from '@prisma/client';

export default async function beritaSeed(prisma: any) {
  const sekolah = await prisma.sekolah.findFirst({
    where: { username: 'admin' },
  });

  if (!sekolah) return;

  const tagsData = [
    { name: 'Pendidikan', slug: 'pendidikan' },
    { name: 'Prestasi', slug: 'prestasi' },
    { name: 'Kegiatan', slug: 'kegiatan' },
    { name: 'Pengumuman', slug: 'pengumuman' },
  ];

  const tags: any[] = [];
  for (const t of tagsData) {
    let tag = await prisma.tag.findFirst({
      where: {
        sekolah_id: sekolah.id,
        name: t.name,
      },
    });

    if (!tag) {
      tag = await prisma.tag.create({
        data: {
          sekolah_id: sekolah.id,
          name: t.name,
          slug: t.slug,
        },
      });
    }
    tags.push(tag);
  }

  const beritaData = [
    {
      title: 'Siswa SMAN 9 Abdya Raih Juara 1 Lomba Karya Ilmiah',
      slug: 'siswa-sman-9-abdya-raih-juara-1-lomba-karya-ilmiah',
      content: 'Alhamdulillah, siswa kami berhasil meraih juara 1 dalam ajang Lomba Karya Tulis Ilmiah tingkat provinsi yang diadakan di Banda Aceh...',
      excerpt: 'Siswa SMAN 9 Abdya berhasil mengukir prestasi gemilang di tingkat provinsi.',
      thumbnail: 'https://images.unsplash.com/photo-1523240715630-19d7f730a38d?q=80&w=1000',
      status: 'PUBLISHED' as any,
      author: 'Admin Sekolah',
      views: 150,
      published_at: new Date(),
    },
    {
      title: 'Pelaksanaan Ujian Semester Ganjil Tahun 2024',
      slug: 'pelaksanaan-ujian-semester-ganjil-tahun-2024',
      content: 'Ujian Semester Ganjil akan dilaksanakan mulai tanggal 5 Desember hingga 15 Desember 2024. Seluruh siswa diharapkan mempersiapkan diri...',
      excerpt: 'Informasi mengenai jadwal dan tata tertib ujian semester ganjil.',
      thumbnail: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?q=80&w=1000',
      status: 'PUBLISHED' as any,
      author: 'Waka Kurikulum',
      views: 85,
      published_at: new Date(),
    },
    {
      title: 'Kegiatan Bakti Sosial Siswa di Lingkungan Sekitar',
      slug: 'kegiatan-bakti-social-siswa-di-lingkungan-sekitar',
      content: 'Dalam rangka memperingati HUT Sekolah, para siswa mengadakan kegiatan bakti sosial berupa pembersihan lingkungan dan pembagian sembako...',
      excerpt: 'Siswa SMAN 9 Abdya menunjukkan kepedulian sosial melalui kegiatan bakti lingkungan.',
      thumbnail: 'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?q=80&w=1000',
      status: 'PUBLISHED' as any,
      author: 'Pembina OSIS',
      views: 120,
      published_at: new Date(),
    },
    {
      title: 'Workshop Literasi Digital bagi Guru dan Staff',
      slug: 'workshop-literasi-digital-bagi-guru-dan-staff',
      content: 'Pentingnya literasi digital di era modern ini membuat SMAN 9 Abdya mengadakan workshop khusus untuk meningkatkan kompetensi guru...',
      excerpt: 'Peningkatan kapasitas guru dalam pemanfaatan teknologi informasi.',
      thumbnail: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?q=80&w=1000',
      status: 'PUBLISHED' as any,
      author: 'Admin IT',
      views: 45,
      published_at: new Date(),
    },
  ];

  for (const b of beritaData) {
    const existingBerita = await prisma.berita.findUnique({
      where: { slug: b.slug },
    });

    if (!existingBerita) {
      await prisma.berita.create({
        data: {
          ...b,
          sekolah_id: sekolah.id,
          berita_tags: {
            create: [
              { tag: { connect: { id: tags[0]?.id } } },
              { tag: { connect: { id: tags[2]?.id } } },
            ],
          },
        },
      });
    }
  }
}
