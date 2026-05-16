import { PrismaClient, StatusPengumuman } from '@prisma/client';

export default async function pengumumanSeed(prisma: PrismaClient) {
  const sekolah = await prisma.sekolah.findFirst({
    where: { username: 'admin' },
  });

  if (!sekolah) return;

  const data = [
    {
      icon: 'ti ti-speakerphone',
      title: 'Pendaftaran Peserta Didik Baru (PPDB) 2025/2026',
      slug: 'pendaftaran-peserta-didik-baru-ppdb-20252026',
      content:
        '<p>Pendaftaran gelombang pertama dibuka mulai 1 Juni 2025 melalui portal resmi sekolah. Seluruh calon siswa diimbau untuk menyiapkan berkas digital seperti Kartu Keluarga, Akta Kelahiran, dan Ijazah terakhir.</p><p>Proses seleksi akan dilakukan secara transparan melalui sistem poin zonasi dan jalur prestasi. Informasi lebih lanjut dapat dilihat pada menu PPDB di website ini.</p>',
      date_label: '1 Juni 2025 - Penting',
      status: StatusPengumuman.PUBLISHED,
    },
    {
      icon: 'ti ti-calendar-event',
      title: 'Jadwal Pengambilan Raport Semester Ganjil',
      slug: 'jadwal-pengambilan-raport-semester-ganjil',
      content:
        '<p>Pengambilan raport dilakukan oleh orang tua/wali murid di ruang kelas masing-masing. Pertemuan dimulai pukul 08.00 WIB dengan agenda rapat komite singkat di aula sebelum pembagian raport.</p><p>Siswa diwajibkan hadir mendampingi orang tua with mengenakan seragam sekolah lengkap.</p>',
      date_label: '15 Des 2024',
      status: StatusPengumuman.PUBLISHED,
    },
    {
      icon: 'ti ti-trophy',
      title: 'Pengumuman Hasil Seleksi Olimpiade Sains',
      slug: 'pengumuman-hasil-seleksi-olimpiade-sains',
      content:
        '<p>Selamat kepada siswa yang lolos ke tingkat provinsi. Nama-nama siswa yang terpilih dapat dilihat pada lampiran di bawah ini. Jadwal pembinaan intensif akan dimulai minggu depan di laboratorium komputer.</p><p>Tetap semangat dan jaga kondisi fisik demi hasil terbaik di tingkat provinsi!</p>',
      date_label: '10 Mei 2025',
      status: StatusPengumuman.PUBLISHED,
    },
    {
      icon: 'ti ti-building-community',
      title: 'Libur Nasional Hari Raya Idul Fitri 1446 H',
      slug: 'libur-nasional-hari-raya-idul-fitri-1446-h',
      content:
        '<p>Sesuai dengan keputusan bersama menteri, sekolah akan meliburkan kegiatan belajar mengajar selama masa cuti bersama Idul Fitri. Kegiatan sekolah akan aktif kembali pada tanggal yang telah ditentukan dalam kalender akademik.</p><p>Segenap keluarga besar sekolah mengucapkan Selamat Hari Raya Idul Fitri, Mohon Maaf Lahir dan Batin.</p>',
      date_label: 'April 2025',
      status: StatusPengumuman.PUBLISHED,
    },
    {
      icon: 'ti ti-shield-check',
      title: 'Update Protokol Kesehatan di Lingkungan Sekolah',
      slug: 'update-protokol-kesehatan-di-lingkungan-sekolah',
      content:
        '<p>Demi menjaga kenyamanan bersama, sekolah kembali mengingatkan pentingnya menjaga kebersihan diri. Fasilitas cuci tangan dan sanitizer telah diperbarui di setiap koridor kelas.</p><p>Mari bersama-sama menjaga lingkungan belajar yang sehat dan aman.</p>',
      date_label: 'Mei 2025',
      status: StatusPengumuman.PUBLISHED,
    },
    // Tambahan untuk pagination
    {
      icon: 'ti ti-news',
      title: 'Workshop Literasi Digital bagi Siswa Kelas X',
      slug: 'workshop-literasi-digital-siswa-kelas-x',
      content: '<p>Kegiatan ini bertujuan meningkatkan pemahaman siswa mengenai keamanan internet dan etika bermedia sosial.</p>',
      date_label: '12 Juni 2025',
      status: StatusPengumuman.PUBLISHED,
    },
    {
      icon: 'ti ti-user-check',
      title: 'Pemilihan Ketua OSIS Periode 2025/2026',
      slug: 'pemilihan-ketua-osis-2025-2026',
      content: '<p>Ayo gunakan hak suaramu! Pemilihan akan dilaksanakan secara e-voting di lab komputer masing-masing kelas.</p>',
      date_label: '20 Juni 2025',
      status: StatusPengumuman.PUBLISHED,
    },
    {
      icon: 'ti ti-ball-football',
      title: 'Turnamen Futsal Antar Kelas (Class Meeting)',
      slug: 'turnamen-futsal-antar-kelas-2025',
      content: '<p>Siapkan tim terbaik kelasmu. Pendaftaran ditutup lusa di ruang OSIS.</p>',
      date_label: '25 Juni 2025',
      status: StatusPengumuman.PUBLISHED,
    },
    {
      icon: 'ti ti-flask',
      title: 'Pameran Karya Ilmiah Remaja',
      slug: 'pameran-karya-ilmiah-remaja-2025',
      content: '<p>Menampilkan inovasi terbaik dari siswa-siswi berbakat sekolah kita di bidang sains dan teknologi.</p>',
      date_label: '30 Juni 2025',
      status: StatusPengumuman.PUBLISHED,
    },
    {
      icon: 'ti ti-music',
      title: 'Pentas Seni Akhir Tahun',
      slug: 'pentas-seni-akhir-tahun-2025',
      content: '<p>Menampilkan bakat musik, tari, dan teater dari berbagai ekstrakurikuler sekolah.</p>',
      date_label: '5 Juli 2025',
      status: StatusPengumuman.PUBLISHED,
    },
    {
      icon: 'ti ti-book',
      title: 'Bazaar Buku Murah di Perpustakaan',
      slug: 'bazaar-buku-murah-2025',
      content: '<p>Dapatkan koleksi buku menarik dengan diskon hingga 50% hanya selama pekan ini.</p>',
      date_label: '10 Juli 2025',
      status: StatusPengumuman.PUBLISHED,
    },
    {
      icon: 'ti ti-plant',
      title: 'Gerakan Penanaman Seribu Pohon',
      slug: 'gerakan-penanaman-seribu-pohon',
      content: '<p>Kegiatan bakti sosial lingkungan dalam rangka hari bumi nasional.</p>',
      date_label: '15 Juli 2025',
      status: StatusPengumuman.PUBLISHED,
    },
    {
      icon: 'ti ti-shirt',
      title: 'Pengumuman Pengambilan Seragam Olahraga Baru',
      slug: 'pengambilan-seragam-olahraga-baru',
      content: '<p>Siswa kelas VII dan X dapat mengambil seragam olahraga di koperasi sekolah mulai jam istirahat pertama.</p>',
      date_label: '20 Juli 2025',
      status: StatusPengumuman.PUBLISHED,
    },
    {
      icon: 'ti ti-certificate',
      title: 'Beasiswa Prestasi Akademik Semester Genap',
      slug: 'beasiswa-prestasi-akademik-genap',
      content: '<p>Daftar penerima beasiswa prestasi dapat dilihat di papan pengumuman ruang guru.</p>',
      date_label: '25 Juli 2025',
      status: StatusPengumuman.PUBLISHED,
    },
    {
      icon: 'ti ti-wifi',
      title: 'Pemeliharaan Jaringan WiFi Sekolah',
      slug: 'pemeliharaan-jaringan-wifi-sekolah',
      content: '<p>Akses internet sekolah akan mengalami gangguan sementara pada hari Sabtu ini karena adanya maintenance rutin.</p>',
      date_label: '27 Juli 2025',
      status: StatusPengumuman.PUBLISHED,
    },
    {
      icon: 'ti ti-bus',
      title: 'Kunjungan Edukasi ke Museum Nasional',
      slug: 'kunjungan-edukasi-museum-nasional',
      content: '<p>Khusus bagi siswa kelas VIII. Kumpul di lapangan utama pukul 07.00 WIB tepat.</p>',
      date_label: '30 Juli 2025',
      status: StatusPengumuman.PUBLISHED,
    },
  ];

  for (const item of data) {
    await prisma.pengumuman.upsert({
      where: {
        slug: item.slug as string,
      },
      update: {
        ...item,
        sekolah_id: sekolah.id,
      },
      create: {
        ...item,
        sekolah_id: sekolah.id,
      },
    });
  }

  console.log('Seeded Pengumuman successfully');
}
