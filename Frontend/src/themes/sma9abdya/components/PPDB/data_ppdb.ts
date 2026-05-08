// ── PPDB Data ──────────────────────────────────────────────

export const jalurList = [
  {
    id: 'zonasi',
    tag: 'Jalur 1',
    tagType: 'blue',
    icon: '🏠',
    title: 'Jalur Zonasi',
    desc: 'Diperuntukkan bagi calon peserta didik yang berdomisili dalam zona wilayah sekolah.',
    syarat: [
      'Berdomisili dalam radius 5 km dari sekolah',
      'Dibuktikan dengan Kartu Keluarga min. 1 tahun',
      'Tidak dipersyaratkan nilai minimum',
    ],
    kuota: 216,
    persen: '60%',
    featured: false,
  },
  {
    id: 'prestasi',
    tag: 'Jalur 2 · Unggulan',
    tagType: 'orange',
    icon: '🏆',
    title: 'Jalur Prestasi',
    desc: 'Bagi siswa berprestasi di bidang akademik maupun non-akademik tingkat kabupaten ke atas.',
    syarat: [
      'Nilai rata-rata rapor min. 80',
      'Juara 1–3 tingkat kabupaten / provinsi / nasional',
      'Sertifikat penghargaan resmi (3 tahun terakhir)',
    ],
    kuota: 108,
    persen: '30%',
    featured: true,
  },
  {
    id: 'afirmasi',
    tag: 'Jalur 3',
    tagType: 'blue',
    icon: '💛',
    title: 'Jalur Afirmasi',
    desc: 'Diperuntukkan bagi calon peserta didik dari keluarga tidak mampu dan penyandang disabilitas.',
    syarat: [
      'Terdaftar sebagai penerima KIP / DTKS',
      'Surat keterangan tidak mampu dari kelurahan',
      'Diprioritaskan berdasarkan jarak domisili',
    ],
    kuota: 36,
    persen: '10%',
    featured: false,
  },
]

export const alurList = [
  { num: 1, icon: 'ti-file-text',   title: 'Buat Akun',     desc: 'Daftar akun dengan email & nomor HP aktif di portal PPDB', status: 'done'   },
  { num: 2, icon: 'ti-forms',       title: 'Isi Formulir',  desc: 'Lengkapi data diri, data orang tua, dan pilih jalur pendaftaran', status: 'done'   },
  { num: 3, icon: 'ti-upload',      title: 'Upload Berkas', desc: 'Upload dokumen persyaratan sesuai jalur yang dipilih', status: 'active' },
  { num: 4, icon: 'ti-search',      title: 'Verifikasi',    desc: 'Panitia memverifikasi berkas. Pantau status via dashboard', status: ''      },
  { num: 5, icon: 'ti-speakerphone',title: 'Pengumuman',    desc: 'Hasil seleksi diumumkan & lakukan daftar ulang jika diterima', status: ''      },
]

export const jadwalZonasi = [
  { kegiatan: 'Sosialisasi PPDB',       tgl: '1–10 Mei 2025',  type: 'muted'  },
  { kegiatan: 'Pendaftaran Online',      tgl: '12–20 Mei 2025', type: ''       },
  { kegiatan: 'Verifikasi Berkas',       tgl: '21–24 Mei 2025', type: ''       },
  { kegiatan: 'Pengumuman Seleksi',      tgl: '26 Mei 2025',    type: 'accent' },
  { kegiatan: 'Daftar Ulang',            tgl: '27–31 Mei 2025', type: ''       },
]

export const jadwalPrestasi = [
  { kegiatan: 'Sosialisasi PPDB',       tgl: '1–10 Mei 2025',  type: 'muted'  },
  { kegiatan: 'Pendaftaran Online',      tgl: '5–15 Mei 2025',  type: 'accent' },
  { kegiatan: 'Seleksi Administrasi',   tgl: '16–19 Mei 2025', type: 'accent' },
  { kegiatan: 'Pengumuman Seleksi',      tgl: '21 Mei 2025',    type: 'accent' },
  { kegiatan: 'Daftar Ulang',            tgl: '22–26 Mei 2025', type: 'accent' },
]

export const syaratUmum = [
  'Ijazah / Surat Keterangan Lulus dari SMP/MTs',
  'Kartu Keluarga (asli & fotokopi)',
  'Akta Kelahiran (asli & fotokopi)',
  'Pas foto terbaru ukuran 3×4 (latar merah, 4 lembar)',
  'Rapor SMP kelas VII–IX (fotokopi legalisir)',
  'NISN (Nomor Induk Siswa Nasional)',
]

export const syaratPrestasi = [
  'Piagam / sertifikat penghargaan (3 tahun terakhir)',
  'Surat rekomendasi dari kepala sekolah asal',
  'Nilai rapor rata-rata minimal 80 (kelas VII–IX)',
]

export const syaratAfirmasi = [
  'Kartu Indonesia Pintar (KIP) atau DTKS',
  'Surat keterangan tidak mampu dari kelurahan/desa',
  'Surat keterangan disabilitas (jika ada)',
]

export const faqList = [
  {
    q: 'Apakah bisa mendaftar lebih dari satu jalur sekaligus?',
    a: 'Tidak. Setiap calon peserta didik hanya diperbolehkan mendaftar melalui satu jalur saja. Pilihlah jalur yang paling sesuai dengan kondisi dan prestasi Anda.',
  },
  {
    q: 'Kapan pengumuman hasil seleksi diumumkan?',
    a: 'Pengumuman hasil seleksi Jalur Prestasi akan dilaksanakan pada 21 Mei 2025, sedangkan Jalur Zonasi dan Afirmasi pada 26 Mei 2025. Hasil bisa dilihat melalui website ini maupun portal PPDB Dinas Pendidikan.',
    open: true,
  },
  {
    q: 'Berapa nilai minimum untuk diterima di jalur zonasi?',
    a: 'Jalur Zonasi tidak menetapkan nilai minimum. Seleksi didasarkan pada jarak domisili calon peserta didik dari sekolah. Semakin dekat domisili, semakin besar peluang diterima.',
  },
  {
    q: 'Dokumen apa saja yang perlu diunggah secara online?',
    a: 'Dokumen yang diunggah meliputi: scan ijazah/SKL, Kartu Keluarga, rapor kelas 7–9, pas foto 3×4. Untuk jalur prestasi tambahkan sertifikat penghargaan. Untuk jalur afirmasi tambahkan KIP atau SKTM dari kelurahan.',
  },
  {
    q: 'Apakah ada biaya pendaftaran PPDB?',
    a: 'Pendaftaran PPDB SMAN 1 Selanga tidak dipungut biaya apapun (gratis). Jika ada pihak yang meminta bayaran atas nama sekolah, harap laporkan ke panitia PPDB segera.',
  },
  {
    q: 'Bagaimana jika berkas saya dinyatakan tidak lengkap?',
    a: 'Jika berkas tidak lengkap, panitia akan mengirimkan notifikasi melalui email dan WhatsApp yang Anda daftarkan. Anda diberikan waktu 2 hari kerja untuk melengkapi kekurangan dokumen.',
  },
]
