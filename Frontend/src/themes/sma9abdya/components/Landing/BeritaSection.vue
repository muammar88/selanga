<template>
  <section id="berita" class="bg-sma-abu-terang py-11 md:py-[72px]">
    <div class="container max-w-[1200px] mx-auto px-4 md:px-6">
      <div class="section-header flex flex-wrap md:flex-nowrap gap-3 md:gap-0 items-start md:items-end justify-between mb-10">
        <div>
          <span class="section-label inline-block text-[11px] font-bold tracking-[2px] uppercase text-sma-biru-muda mb-2">📰 Informasi Terkini</span>
          <h2 class="section-title font-poppins text-2xl md:text-[32px] text-sma-teks leading-tight">Berita & <span class="text-sma-biru">Pengumuman</span></h2>
        </div>
        <a href="#" class="lihat-semua text-[13px] text-sma-biru no-underline font-semibold border-[1.5px] border-sma-biru py-2 px-[18px] rounded-[20px] transition-all whitespace-nowrap hover:bg-sma-biru hover:text-white">Semua Berita →</a>
      </div>
      
      <div class="berita-grid grid grid-cols-1 md:grid-cols-[1.6fr_1fr] gap-4 md:gap-6">
        <!-- Berita Utama -->
        <a class="berita-utama block bg-white rounded-2xl overflow-hidden shadow-sma-shadow transition-transform duration-300 hover:-translate-y-1 no-underline text-inherit" href="#">
          <div class="gambar h-[180px] md:h-[240px] relative overflow-hidden bg-gradient-to-br from-sma-biru to-sma-biru-muda">
            <img src="https://picsum.photos/seed/schoolbuild/700/300" alt="Berita Utama" class="w-full h-full object-cover block opacity-90">
            <span class="kategori-badge absolute top-4 left-4 bg-sma-aksen text-sma-biru-tua text-[11px] font-bold py-1 px-3 rounded-xl uppercase tracking-[.5px]">Unggulan</span>
          </div>
          <div class="isi p-[18px] md:p-6">
            <div class="meta text-xs text-sma-teks-abu mb-2.5 flex flex-wrap gap-1.5 md:gap-4">
              <span>📅 2 Mei 2025</span>
              <span>👤 Humas SMAN 1 Selanga</span>
              <span>👁 1.204 dibaca</span>
            </div>
            <h3 class="font-poppins text-[17px] md:text-xl text-sma-teks mb-2.5 leading-[1.35]">SMAN 1 Selanga Raih Peringkat Terbaik Ujian Nasional Tingkat Kabupaten Tahun 2025</h3>
            <p class="text-[13.5px] text-sma-teks-abu leading-[1.65]">Hasil ujian nasional telah diumumkan oleh Dinas Pendidikan Kabupaten. SMAN 1 Selanga berhasil meraih peringkat pertama dengan rata-rata nilai tertinggi dibanding sekolah lain di wilayah ini. Capaian luar biasa ini merupakan buah dari kerja keras seluruh sivitas akademika...</p>
          </div>
        </a>
        
        <!-- Berita Kecil -->
        <div class="berita-list flex flex-col gap-3 md:gap-[14px]">
          <a v-for="(berita, index) in beritaKecil" :key="index" class="berita-kecil bg-white rounded-xl overflow-hidden shadow-sma-shadow flex no-underline text-inherit transition-transform duration-200 hover:translate-x-1" href="#">
            <div class="thumb w-[72px] md:w-[100px] min-h-[80px] md:min-h-[90px] shrink-0 bg-gradient-to-br from-sma-biru to-sma-biru-muda relative overflow-hidden">
              <img :src="berita.img" :alt="berita.title" class="w-full h-full object-cover">
            </div>
            <div class="isi p-[10px_12px] md:p-[14px_16px] flex-1">
              <div class="kategori text-[10px] font-bold text-sma-biru-muda uppercase tracking-[.8px] mb-1">{{ berita.category }}</div>
              <h4 class="text-[13px] md:text-[13.5px] font-semibold text-sma-teks leading-normal md:leading-[1.4] mb-1.5">{{ berita.title }}</h4>
              <div class="tgl text-xs md:text-[11px] text-sma-teks-abu">📅 {{ berita.date }}</div>
            </div>
          </a>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
const beritaKecil = [
  {
    title: 'Peluncuran Program Kelas Unggulan Matematika dan Sains TA 2025/2026',
    category: 'Akademik',
    date: '30 April 2025',
    img: 'https://picsum.photos/seed/mathclass/200/150'
  },
  {
    title: 'Tim Paskibra SMAN 1 Selanga Juara 1 Tingkat Provinsi Aceh 2025',
    category: 'Prestasi',
    date: '25 April 2025',
    img: 'https://picsum.photos/seed/ceremony/200/150'
  },
  {
    title: 'Festival Seni & Budaya Tahunan SMAN 1 Selanga Sukses Digelar',
    category: 'Kegiatan',
    date: '18 April 2025',
    img: 'https://picsum.photos/seed/artfest/200/150'
  },
  {
    title: 'Laboratorium Komputer Baru Berteknologi AI Resmi Dibuka untuk Siswa',
    category: 'Fasilitas',
    date: '10 April 2025',
    img: 'https://picsum.photos/seed/computer/200/150'
  }
];
</script>

<style scoped>
.shadow-sma-shadow {
  box-shadow: 0 4px 24px rgba(26,122,191,0.12);
}
</style>
