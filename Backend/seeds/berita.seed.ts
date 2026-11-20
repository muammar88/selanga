export default async function beritaSeed(prisma: any) {
  const allSekolah = await prisma.sekolah.findMany();

  for (const sekolah of allSekolah) {
    const tagsData = [
      { name: 'Pendidikan', slug: 'pendidikan' },
      { name: 'Prestasi', slug: 'prestasi' },
      { name: 'Kegiatan', slug: 'kegiatan' },
      { name: 'Pengumuman', slug: 'pengumuman' },
      { name: 'Ekskul', slug: 'ekskul' },
      { name: 'Kurikulum', slug: 'kurikulum' },
      { name: 'Opini', slug: 'opini' },
      { name: 'Informasi', slug: 'informasi' },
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
            slug: `${t.slug}-${sekolah.id}`, // Ensure unique slug if needed, though tag is per school
          },
        });
      }
      tags.push(tag);
    }

    const beritaData = [
      {
        title: `Siswa ${sekolah.name} Raih Juara 1 Lomba Karya Ilmiah`,
        slug: `siswa-${sekolah.username}-raih-juara-1-lomba-karya-ilmiah`,
        content:
          `<p>Alhamdulillah, siswa kami berhasil meraih juara 1 dalam ajang Lomba Karya Tulis Ilmiah tingkat provinsi yang diadakan di Banda Aceh. Prestasi ini merupakan hasil kerja keras tim dan bimbingan guru yang luar biasa selama berbulan-bulan.</p><p>Kepala Sekolah menyatakan rasa bangganya terhadap pencapaian ini. "Ini membuktikan bahwa siswa kita mampu bersaing di tingkat provinsi. Kami akan terus mendukung segala bentuk inovasi dan kreativitas siswa," ujarnya saat penyambutan sang juara di lapangan sekolah.</p><h3>Harapan ke Depan</h3><p>Diharapkan prestasi ini dapat memicu semangat siswa lain untuk terus berkarya dan berinovasi demi kemajuan sekolah dan daerah. Tim karya ilmiah berencana untuk mengembangkan penelitian mereka ke tingkat nasional pada ajang kompetisi sains tahun depan.</p>`,
        excerpt:
          `Siswa ${sekolah.name} berhasil mengukir prestasi gemilang di tingkat provinsi.`,
        thumbnail: '1778702979203-tes2.webp',
        status: 'PUBLISHED' as any,
        author: 'Admin Sekolah',
        views: 150,
        is_unggulan: true,
        published_at: new Date(new Date().setDate(new Date().getDate() - 1)), // Kemarin
        tagIndices: [0, 1],
      },
      {
        title: 'Pelaksanaan Ujian Semester Ganjil Tahun 2024',
        slug: `pelaksanaan-ujian-semester-ganjil-tahun-2024-${sekolah.id}`,
        content:
          '<p>Ujian Semester Ganjil akan dilaksanakan mulai tanggal 5 Desember hingga 15 Desember 2024. Seluruh siswa diharapkan mempersiapkan diri dengan baik dan menaati seluruh tata tertib yang berlaku. Panitia ujian telah membagikan jadwal lengkap ke masing-masing ketua kelas.</p><ul><li>Siswa wajib hadir 15 menit sebelum ujian dimulai.</li><li>Membawa alat tulis masing-masing dan kartu peserta ujian.</li><li>Tidak diperkenankan membawa alat komunikasi dalam bentuk apapun.</li></ul><p>Bagi siswa yang belum menyelesaikan administrasi, diimbau untuk segera melapor ke bagian tata usaha agar tidak menemui kendala saat mengambil nomor ujian. Mari junjung tinggi kejujuran demi hasil yang berkah!</p>',
        excerpt:
          'Informasi mengenai jadwal dan tata tertib ujian semester ganjil.',
        thumbnail: '1778702616698-tes1.webp',
        status: 'PUBLISHED' as any,
        author: 'Waka Kurikulum',
        views: 85,
        is_unggulan: true,
        published_at: new Date(new Date().setDate(new Date().getDate() - 2)),
        tagIndices: [5, 7],
      },
      {
        title: 'Kegiatan Bakti Sosial Siswa di Lingkungan Sekitar',
        slug: `kegiatan-bakti-social-siswa-di-lingkungan-sekitar-${sekolah.id}`,
        content:
          '<p>Dalam rangka memperingati HUT Sekolah, para siswa mengadakan kegiatan bakti sosial berupa pembersihan lingkungan dan pembagian sembako kepada masyarakat yang membutuhkan di sekitar lingkungan sekolah.</p><p>Kegiatan ini diikuti oleh perwakilan dari masing-masing ekstrakurikuler dan dipandu langsung oleh Pembina OSIS. Bantuan berupa puluhan paket sembako diserahkan langsung kepada panti asuhan terdekat dan warga kurang mampu.</p><blockquote>"Kami sangat berterima kasih atas kepedulian adik-adik SMAN 9 Abdya. Semoga ilmunya berkah dan sekolahnya makin maju," ujar salah satu warga penerima bantuan.</blockquote><p>Kegiatan ini diharapkan menjadi agenda tahunan untuk memupuk rasa simpati dan empati siswa terhadap realitas sosial di sekitar mereka.</p>',
        excerpt:
          `${sekolah.name} menunjukkan kepedulian sosial melalui kegiatan bakti lingkungan.`,
        thumbnail: '1778702979203-tes2.webp',
        status: 'PUBLISHED' as any,
        author: 'Pembina OSIS',
        views: 120,
        is_unggulan: false,
        published_at: new Date(new Date().setDate(new Date().getDate() - 3)),
        tagIndices: [2, 7],
      },
    ];

    for (const b of beritaData) {
      const existingBerita = await prisma.berita.findFirst({
        where: { slug: b.slug, sekolah_id: sekolah.id },
      });

      if (!existingBerita) {
        const { tagIndices, ...beritaFields } = b as any;
        await prisma.berita.create({
          data: {
            ...beritaFields,
            sekolah_id: sekolah.id,
            berita_tags: {
              create: tagIndices.map((index: number) => ({
                tag: { connect: { id: tags[index]?.id } },
              })),
            },
          },
        });
      }
    }
  }
}
