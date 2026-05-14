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
      content:
        '<p>Alhamdulillah, siswa kami berhasil meraih juara 1 dalam ajang Lomba Karya Tulis Ilmiah tingkat provinsi yang diadakan di Banda Aceh. Prestasi ini merupakan hasil kerja keras tim dan bimbingan guru yang luar biasa selama berbulan-bulan.</p><p>Kepala Sekolah menyatakan rasa bangganya terhadap pencapaian ini. "Ini membuktikan bahwa siswa kita mampu bersaing di tingkat provinsi. Kami akan terus mendukung segala bentuk inovasi dan kreativitas siswa," ujarnya saat penyambutan sang juara di lapangan sekolah.</p><h3>Harapan ke Depan</h3><p>Diharapkan prestasi ini dapat memicu semangat siswa lain untuk terus berkarya dan berinovasi demi kemajuan sekolah dan daerah. Tim karya ilmiah berencana untuk mengembangkan penelitian mereka ke tingkat nasional pada ajang kompetisi sains tahun depan.</p>',
      excerpt:
        'Siswa SMAN 9 Abdya berhasil mengukir prestasi gemilang di tingkat provinsi.',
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
      slug: 'pelaksanaan-ujian-semester-ganjil-tahun-2024',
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
      slug: 'kegiatan-bakti-social-siswa-di-lingkungan-sekitar',
      content:
        '<p>Dalam rangka memperingati HUT Sekolah, para siswa mengadakan kegiatan bakti sosial berupa pembersihan lingkungan dan pembagian sembako kepada masyarakat yang membutuhkan di sekitar lingkungan sekolah.</p><p>Kegiatan ini diikuti oleh perwakilan dari masing-masing ekstrakurikuler dan dipandu langsung oleh Pembina OSIS. Bantuan berupa puluhan paket sembako diserahkan langsung kepada panti asuhan terdekat dan warga kurang mampu.</p><blockquote>"Kami sangat berterima kasih atas kepedulian adik-adik SMAN 9 Abdya. Semoga ilmunya berkah dan sekolahnya makin maju," ujar salah satu warga penerima bantuan.</blockquote><p>Kegiatan ini diharapkan menjadi agenda tahunan untuk memupuk rasa simpati dan empati siswa terhadap realitas sosial di sekitar mereka.</p>',
      excerpt:
        'Siswa SMAN 9 Abdya menunjukkan kepedulian sosial melalui kegiatan bakti lingkungan.',
      thumbnail: '1778702979203-tes2.webp',
      status: 'PUBLISHED' as any,
      author: 'Pembina OSIS',
      views: 120,
      is_unggulan: false,
      published_at: new Date(new Date().setDate(new Date().getDate() - 3)),
      tagIndices: [2, 7],
    },
    {
      title: 'Workshop Literasi Digital bagi Guru dan Staff',
      slug: 'workshop-literasi-digital-bagi-guru-dan-staff',
      content:
        '<p>Pentingnya literasi digital di era modern ini membuat SMAN 9 Abdya mengadakan workshop khusus untuk meningkatkan kompetensi guru dalam memanfaatkan teknologi informasi untuk proses pembelajaran.</p><p>Workshop yang berlangsung selama dua hari ini menghadirkan pemateri dari balai diklat provinsi. Materi yang disampaikan meliputi pemanfaatan kecerdasan buatan (AI) dalam menyusun modul ajar, hingga cara menggunakan platform e-learning sekolah dengan optimal.</p><p>Antusiasme guru sangat terlihat dari banyaknya pertanyaan yang diajukan selama sesi praktik. Dengan adanya pelatihan ini, diharapkan proses belajar mengajar di kelas akan semakin interaktif, modern, dan sejalan dengan perkembangan kurikulum merdeka.</p>',
      excerpt:
        'Peningkatan kapasitas guru dalam pemanfaatan teknologi informasi.',
      thumbnail: '1778702616698-tes1.webp',
      status: 'PUBLISHED' as any,
      author: 'Admin IT',
      views: 45,
      is_unggulan: false,
      published_at: new Date(new Date().setDate(new Date().getDate() - 4)),
      tagIndices: [0, 5],
    },
    {
      title: 'Rapat Persiapan Penerimaan Peserta Didik Baru (PPDB)',
      slug: 'rapat-persiapan-penerimaan-peserta-didik-baru-ppdb',
      content:
        '<p>Kepala sekolah beserta jajaran komite sekolah mengadakan rapat koordinasi untuk mempersiapkan alur pendaftaran PPDB tahun ajaran mendatang agar berjalan lancar dan transparan. Rapat ini membahas evaluasi pelaksanaan PPDB tahun lalu dan langkah perbaikannya.</p><p>Salah satu fokus utama adalah optimalisasi sistem pendaftaran online agar server tidak *down* saat hari pertama pendaftaran dibuka. Selain itu, kuota untuk masing-masing jalur (Zonasi, Prestasi, dan Afirmasi) juga telah disepakati.</p><p>Informasi lebih lanjut terkait persyaratan dan jadwal resmi pendaftaran akan dipublikasikan di website ini dalam waktu dekat. Para orang tua diimbau untuk terus memantau pembaruan informasi dari panitia resmi.</p>',
      excerpt: 'Persiapan matang dilakukan untuk menyambut calon siswa baru.',
      thumbnail: '1778702979203-tes2.webp',
      status: 'PUBLISHED' as any,
      author: 'Kepala Sekolah',
      views: 30,
      is_unggulan: false,
      published_at: new Date(new Date().setDate(new Date().getDate() - 5)),
      tagIndices: [3, 7],
    },
    {
      title: 'Kunjungan Edukasi ke Museum Aceh',
      slug: 'kunjungan-edukasi-ke-museum-aceh',
      content:
        '<p>Siswa kelas X melakukan kunjungan edukasi ke Museum Aceh untuk mempelajari sejarah dan kebudayaan lokal secara langsung. Kegiatan ini merupakan bagian dari implementasi Proyek Penguatan Profil Pelajar Pancasila (P5) dengan tema Kearifan Lokal.</p><p>Rombongan yang terdiri dari 150 siswa dan 10 guru pendamping disambut hangat oleh pemandu museum. Siswa diajak berkeliling melihat peninggalan sejarah kesultanan Aceh, rumah adat, hingga diorama perjuangan pahlawan nasional.</p><p>Kegiatan ini diharapkan dapat menumbuhkan rasa cinta tanah air dan menghargai nilai-nilai luhur budaya nenek moyang yang tak ternilai harganya. Setiap siswa diwajibkan menyusun laporan pengamatan sepulang dari kegiatan ini.</p>',
      excerpt: 'Belajar sejarah secara langsung melalui kunjungan ke museum.',
      thumbnail: '1778702616698-tes1.webp',
      status: 'PUBLISHED' as any,
      author: 'Guru Sejarah',
      views: 210,
      is_unggulan: true,
      published_at: new Date(new Date().setDate(new Date().getDate() - 6)),
      tagIndices: [0, 2],
    },
    {
      title: 'Lomba Kebersihan Kelas Antar Angkatan',
      slug: 'lomba-kebersihan-kelas-antar-angkatan',
      content:
        '<p>Dalam rangka menjaga keindahan lingkungan sekolah, OSIS menyelenggarakan lomba kebersihan kelas. Setiap kelas berlomba untuk menghias dan membersihkan ruangan mereka masing-masing. Penilaian dilakukan tanpa pemberitahuan jadwal pasti (sidak) selama satu bulan penuh.</p><ul><li>Aspek Penilaian:</li><li>Kebersihan lantai dan jendela.</li><li>Kelengkapan alat kebersihan kelas.</li><li>Kerapian susunan meja dan kursi.</li><li>Kreativitas mading kelas.</li></ul><p>Pemenang lomba akan mendapatkan piala bergilir dari Kepala Sekolah serta hadiah menarik berupa dana pembinaan kelas. Semangat gotong royong dan tanggung jawab siswa benar-benar diuji melalui ajang bergengsi antarkelas ini.</p>',
      excerpt:
        'Semangat gotong royong siswa dalam menjaga kebersihan lingkungan sekolah.',
      thumbnail: '1778702979203-tes2.webp',
      status: 'PUBLISHED' as any,
      author: 'Ketua OSIS',
      views: 55,
      is_unggulan: false,
      published_at: new Date(new Date().setDate(new Date().getDate() - 7)),
      tagIndices: [2, 4],
    },
    {
      title: 'Penerimaan Mahasiswa PPL dari Unsyiah',
      slug: 'penerimaan-mahasiswa-ppl-dari-unsyiah',
      content:
        '<p>SMAN 9 Abdya kembali menyambut kedatangan mahasiswa Praktik Pengalaman Lapangan (PPL) dari Fakultas Keguruan dan Ilmu Pendidikan, Universitas Syiah Kuala. Acara serah terima dilakukan secara simbolis di ruang dewan guru.</p><p>Sebanyak 12 mahasiswa dari berbagai program studi akan mendampingi guru pamong dalam proses belajar mengajar selama satu semester ke depan. Mereka akan menerapkan ilmu pedagogik yang telah didapat di bangku kuliah secara langsung kepada para siswa.</p><p>Kepala sekolah berharap para mahasiswa PPL dapat beradaptasi dengan baik, membawa inovasi dalam metode pembelajaran, serta menjalin kedekatan yang positif dengan seluruh warga sekolah.</p>',
      excerpt: 'Kolaborasi pendidikan antara sekolah dan universitas.',
      thumbnail: '1778702616698-tes1.webp',
      status: 'PUBLISHED' as any,
      author: 'Waka Humas',
      views: 40,
      is_unggulan: false,
      published_at: new Date(new Date().setDate(new Date().getDate() - 8)),
      tagIndices: [0, 7],
    },
    {
      title: 'Pelepasan Siswa Kelas XII Angkatan 2024',
      slug: 'pelepasan-siswa-kelas-xii-angkatan-2024',
      content:
        '<p>Acara perpisahan yang penuh haru dilaksanakan untuk melepas siswa kelas XII yang telah menyelesaikan pendidikan mereka. Mengusung tema "Melangkah Maju Meraih Mimpi", acara ini berlangsung meriah di gedung aula serbaguna pada hari Sabtu lalu.</p><p>Terdapat berbagai penampilan memukau dari adik-adik kelas, mulai dari tarian tradisional, paduan suara, hingga pembacaan puisi perpisahan. Puncak acara adalah prosesi pengalungan medali kelulusan oleh Kepala Sekolah kepada perwakilan siswa terbaik.</p><p>Mewakili para guru, Wali Kelas XII menyampaikan pesan agar seluruh lulusan menjaga nama baik almamater, tidak pernah berhenti belajar, dan terus mengejar cita-cita. Semoga kalian semua sukses di jenjang pendidikan selanjutnya maupun di dunia kerja!</p>',
      excerpt: 'Momen perpisahan yang berkesan bagi seluruh civitas akademika.',
      thumbnail: '1778702979203-tes2.webp',
      status: 'PUBLISHED' as any,
      author: 'Waka Kesiswaan',
      views: 320,
      is_unggulan: false,
      published_at: new Date(new Date().setDate(new Date().getDate() - 9)),
      tagIndices: [2, 3],
    },
  ];

  for (const b of beritaData) {
    const existingBerita = await prisma.berita.findUnique({
      where: { slug: b.slug },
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
