import { PrismaClient } from '@prisma/client';

export default async function ppdbLandingSeed(prisma: PrismaClient) {
  // Cari semua sekolah yang menggunakan theme 'sma9abdya'
  const sekolahList = await prisma.sekolah.findMany({
    where: {
      theme_path: 'sma9abdya',
    },
  });

  for (const sekolah of sekolahList) {
    // Cari PPDB aktif untuk sekolah ini
    const activePpdb = await prisma.ppdb.findFirst({
      where: {
        sekolah_id: sekolah.id,
        active: true,
      },
    });

    if (!activePpdb) {
      console.log(`Tidak ada PPDB aktif untuk sekolah ${sekolah.name}`);
      continue;
    }

    const ppdbId = activePpdb.id;
    const sekolahId = sekolah.id;

    // Bersihkan data landing PPDB sebelumnya jika ada (karena on cascade delete, 
    await prisma.ppdbJalur.deleteMany({ where: { ppdb_id: ppdbId } });
    await prisma.ppdbSyarat.deleteMany({ where: { ppdb_id: ppdbId } });
    await prisma.ppdbSyaratUmum.deleteMany({ where: { ppdb_id: ppdbId } });
    await prisma.ppdbAlur.deleteMany({ where: { ppdb_id: ppdbId } });
    await prisma.ppdbJadwal.deleteMany({ where: { ppdb_id: ppdbId } });
    await prisma.ppdbFaq.deleteMany({ where: { sekolah_id: sekolahId } });

    console.log(`Menyemai data landing PPDB untuk ${sekolah.name} (PPDB ID: ${ppdbId})...`);

    // Jalur Zonasi
    const zonasi = await prisma.ppdbJalur.create({
      data: {
        ppdb_id: ppdbId,
        name: 'Zonasi',
        tag: 'Jalur 1',
        tag_type: 'blue',
        icon: '🏠',
        description: 'Diperuntukkan bagi calon peserta didik yang berdomisili dalam zona wilayah sekolah.',
        kuota: 216,
        persen: '60%',
        featured: false,
      },
    });

    // Jalur Prestasi
    const prestasi = await prisma.ppdbJalur.create({
      data: {
        ppdb_id: ppdbId,
        name: 'Prestasi',
        tag: 'Jalur 2 · Unggulan',
        tag_type: 'orange',
        icon: '🏆',
        description: 'Bagi siswa berprestasi di bidang akademik maupun non-akademik tingkat kabupaten ke atas.',
        kuota: 108,
        persen: '30%',
        featured: true,
      },
    });

    // Jalur Afirmasi
    const afirmasi = await prisma.ppdbJalur.create({
      data: {
        ppdb_id: ppdbId,
        name: 'Afirmasi',
        tag: 'Jalur 3',
        tag_type: 'blue',
        icon: '💛',
        description: 'Diperuntukkan bagi calon peserta didik dari keluarga tidak mampu dan penyandang disabilitas.',
        kuota: 36,
        persen: '10%',
        featured: false,
      },
    });

    // Syarat Umum (menggunakan model baru PpdbSyaratUmum)
    const syaratUmum = [
      'Ijazah / Surat Keterangan Lulus dari SMP/MTs',
      'Kartu Keluarga (asli & fotokopi)',
      'Akta Kelahiran (asli & fotokopi)',
      'Pas foto terbaru ukuran 3×4 (latar merah, 4 lembar)',
      'Rapor SMP kelas VII–IX (fotokopi legalisir)',
      'NISN (Nomor Induk Siswa Nasional)',
    ];

    for (const s of syaratUmum) {
      await prisma.ppdbSyaratUmum.create({
        data: {
          ppdb_id: ppdbId,
          description: s,
        },
      });
    }

    // Syarat Zonasi
    const syaratZonasi = [
      'Berdomisili dalam radius 5 km dari sekolah',
      'Dibuktikan dengan Kartu Keluarga min. 1 tahun',
      'Tidak dipersyaratkan nilai minimum',
    ];
    for (const s of syaratZonasi) {
      await prisma.ppdbSyarat.create({
        data: {
          ppdb_id: ppdbId,
          jalur_id: zonasi.id,
          description: s,
        },
      });
    }

    // Syarat Prestasi
    const syaratPrestasiData = [
      'Piagam / sertifikat penghargaan (3 tahun terakhir)',
      'Surat rekomendasi dari kepala sekolah asal',
      'Nilai rapor rata-rata minimal 80 (kelas VII–IX)',
      'Juara 1–3 tingkat kabupaten / provinsi / nasional',
      'Sertifikat penghargaan resmi (3 tahun terakhir)',
    ];
    for (const s of syaratPrestasiData) {
      await prisma.ppdbSyarat.create({
        data: {
          ppdb_id: ppdbId,
          jalur_id: prestasi.id,
          description: s,
        },
      });
    }

    // Syarat Afirmasi
    const syaratAfirmasiData = [
      'Kartu Indonesia Pintar (KIP) atau DTKS',
      'Surat keterangan tidak mampu dari kelurahan/desa',
      'Surat keterangan disabilitas (jika ada)',
      'Terdaftar sebagai penerima KIP / DTKS',
      'Surat keterangan tidak mampu dari kelurahan',
      'Diprioritaskan berdasarkan jarak domisili',
    ];
    for (const s of syaratAfirmasiData) {
      await prisma.ppdbSyarat.create({
        data: {
          ppdb_id: ppdbId,
          jalur_id: afirmasi.id,
          description: s,
        },
      });
    }

    // Alur
    const alurList = [
      { num: 1, icon: 'ti-file-text',   title: 'Buat Akun',     description: 'Daftar akun dengan email & nomor HP aktif di portal PPDB', status: 'done'   },
      { num: 2, icon: 'ti-forms',       title: 'Isi Formulir',  description: 'Lengkapi data diri, data orang tua, dan pilih jalur pendaftaran', status: 'done'   },
      { num: 3, icon: 'ti-upload',      title: 'Upload Berkas', description: 'Upload dokumen persyaratan sesuai jalur yang dipilih', status: 'active' },
      { num: 4, icon: 'ti-search',      title: 'Verifikasi',    description: 'Panitia memverifikasi berkas. Pantau status via dashboard', status: 'process'      },
      { num: 5, icon: 'ti-speakerphone',title: 'Pengumuman',    description: 'Hasil seleksi diumumkan & lakukan daftar ulang jika diterima', status: 'process'      },
    ];

    for (const a of alurList) {
      await prisma.ppdbAlur.create({
        data: {
          ppdb_id: ppdbId,
          ...a,
        },
      });
    }

    // Jadwal Zonasi
    const jadwalZonasi = [
      { kegiatan: 'Sosialisasi PPDB',       tgl: '1–10 Mei 2025',  type: 'muted'  },
      { kegiatan: 'Pendaftaran Online',      tgl: '12–20 Mei 2025', type: ''       },
      { kegiatan: 'Verifikasi Berkas',       tgl: '21–24 Mei 2025', type: ''       },
      { kegiatan: 'Pengumuman Seleksi',      tgl: '26 Mei 2025',    type: 'accent' },
      { kegiatan: 'Daftar Ulang',            tgl: '27–31 Mei 2025', type: ''       },
    ];

    for (const j of jadwalZonasi) {
      await prisma.ppdbJadwal.create({
        data: {
          ppdb_id: ppdbId,
          jalur_id: zonasi.id,
          kegiatan: j.kegiatan,
          tgl: j.tgl,
          type: j.type,
        },
      });
    }

    // Jadwal Prestasi
    const jadwalPrestasi = [
      { kegiatan: 'Sosialisasi PPDB',       tgl: '1–10 Mei 2025',  type: 'muted'  },
      { kegiatan: 'Pendaftaran Online',      tgl: '5–15 Mei 2025',  type: 'accent' },
      { kegiatan: 'Seleksi Administrasi',   tgl: '16–19 Mei 2025', type: 'accent' },
      { kegiatan: 'Pengumuman Seleksi',      tgl: '21 Mei 2025',    type: 'accent' },
      { kegiatan: 'Daftar Ulang',            tgl: '22–26 Mei 2025', type: 'accent' },
    ];

    for (const j of jadwalPrestasi) {
      await prisma.ppdbJadwal.create({
        data: {
          ppdb_id: ppdbId,
          jalur_id: prestasi.id,
          kegiatan: j.kegiatan,
          tgl: j.tgl,
          type: j.type,
        },
      });
    }

    // FAQ
    const faqList = [
      {
        question: 'Apakah bisa mendaftar lebih dari satu jalur sekaligus?',
        answer: 'Tidak. Setiap calon peserta didik hanya diperbolehkan mendaftar melalui satu jalur saja. Pilihlah jalur yang paling sesuai dengan kondisi dan prestasi Anda.',
        is_open: false,
      },
      {
        question: 'Kapan pengumuman hasil seleksi diumumkan?',
        answer: 'Pengumuman hasil seleksi Jalur Prestasi akan dilaksanakan pada 21 Mei 2025, sedangkan Jalur Zonasi dan Afirmasi pada 26 Mei 2025. Hasil bisa dilihat melalui website ini maupun portal PPDB Dinas Pendidikan.',
        is_open: true,
      },
      {
        question: 'Berapa nilai minimum untuk diterima di jalur zonasi?',
        answer: 'Jalur Zonasi tidak menetapkan nilai minimum. Seleksi didasarkan pada jarak domisili calon peserta didik dari sekolah. Semakin dekat domisili, semakin besar peluang diterima.',
        is_open: false,
      },
      {
        question: 'Dokumen apa saja yang perlu diunggah secara online?',
        answer: 'Dokumen yang diunggah meliputi: scan ijazah/SKL, Kartu Keluarga, rapor kelas 7–9, pas foto 3×4. Untuk jalur prestasi tambahkan sertifikat penghargaan. Untuk jalur afirmasi tambahkan KIP atau SKTM dari kelurahan.',
        is_open: false,
      },
      {
        question: 'Apakah ada biaya pendaftaran PPDB?',
        answer: 'Pendaftaran PPDB SMAN 1 Selanga tidak dipungut biaya apapun (gratis). Jika ada pihak yang meminta bayaran atas nama sekolah, harap laporkan ke panitia PPDB segera.',
        is_open: false,
      },
      {
        question: 'Bagaimana jika berkas saya dinyatakan tidak lengkap?',
        answer: 'Jika berkas tidak lengkap, panitia akan mengirimkan notifikasi melalui email dan WhatsApp yang Anda daftarkan. Anda diberikan waktu 2 hari kerja untuk melengkapi kekurangan dokumen.',
        is_open: false,
      },
    ];

    for (const f of faqList) {
      await prisma.ppdbFaq.create({
        data: {
          sekolah_id: sekolahId,
          ...f,
        },
      });
    }
  }
}
