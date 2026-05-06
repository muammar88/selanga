<template>
  <section id="pengumuman" class="bg-sma-abu-terang py-11 md:py-[60px]">
    <div class="container max-w-[1200px] mx-auto px-4 md:px-6">
      <div class="pengumuman-grid grid grid-cols-1 md:grid-cols-[2fr_1fr] gap-6 md:gap-8">
        <div>
          <div class="mb-7 md:mb-[28px]">
            <span class="section-label inline-block text-[11px] font-bold tracking-[2px] uppercase text-sma-biru-muda mb-2">📋 Informasi Penting</span>
            <h2 class="section-title font-poppins text-2xl md:text-[32px] text-sma-teks leading-tight">Pengumuman <span class="text-sma-biru">Terbaru</span></h2>
          </div>
          <div class="peng-scroll flex flex-col gap-3 max-h-none md:max-h-[400px] overflow-y-visible md:overflow-y-auto pr-0 md:pr-2 custom-scrollbar">
            <a v-for="(item, index) in pengumumanItems" :key="index" class="peng-item bg-white rounded-xl p-[14px_16px] md:p-[18px_20px] flex gap-3 md:gap-4 items-start shadow-[0_2px_10px_rgba(0,0,0,0.05)] no-underline text-inherit transition-all hover:shadow-sma-shadow hover:translate-x-1" href="#">
              <div class="peng-ikon w-[38px] md:w-11 h-[38px] md:h-11 rounded-lg bg-sma-biru/10 flex items-center justify-center text-lg md:text-xl shrink-0" :class="item.iconClass">
                {{ item.icon }}
              </div>
              <div class="peng-isi">
                <h5 class="text-[13px] md:text-sm font-semibold mb-1 text-sma-teks">{{ item.title }}</h5>
                <p class="text-[11.5px] md:text-xs text-sma-teks-abu">{{ item.desc }}</p>
                <div class="tgl text-[11px] text-sma-bir-muda font-bold mt-1 text-sma-biru-muda">📅 {{ item.date }}</div>
              </div>
            </a>
          </div>
        </div>

        <!-- Sosial Media -->
        <div class="sosmed-panel bg-white rounded-2xl p-[18px] md:p-6 shadow-sma-shadow h-fit">
          <h3 class="font-poppins text-lg mb-[18px] text-sma-teks">Ikuti Kami 📲</h3>
          <a v-for="(sosmed, index) in sosmedItems" :key="index" class="sosmed-item flex items-center gap-3.5 py-3 border-b border-sma-abu last:border-b-0 no-underline text-inherit transition-transform hover:translate-x-1" href="#">
            <div class="sosmed-ikon w-9 md:w-[42px] h-9 md:h-[42px] rounded-lg flex items-center justify-center text-base md:text-lg shrink-0 text-white" :class="sosmed.bgClass">
              {{ sosmed.icon }}
            </div>
            <div class="sosmed-info">
              <div class="nama text-sm font-semibold text-sma-teks">{{ sosmed.name }}</div>
              <div class="handle text-xs text-sma-teks-abu">{{ sosmed.handle }}</div>
              <div class="followers text-[11px] text-sma-biru-muda font-bold">{{ sosmed.followers }}</div>
            </div>
          </a>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
const pengumumanItems = [
  { icon: '📢', title: 'Pengumuman Hasil Seleksi PPDB Jalur Zonasi 2025', desc: 'Siswa yang lulus seleksi diharapkan melakukan daftar ulang pada 10–15 Juni 2025', date: '2 Mei 2025 — Penting' },
  { icon: '🚨', title: 'Jadwal Ujian Akhir Semester Genap 2024/2025', desc: 'UAS dilaksanakan tanggal 13–17 Mei 2025. Harap persiapkan diri dengan baik.', date: '30 April 2025 — Akademik', iconClass: '!bg-red-600/10' },
  { icon: '📄', title: 'Pengisian Kartu Rencana Studi (KRS) Semester Ganjil 2025/2026', desc: 'Pengisian KRS dilakukan secara online melalui portal akademik mulai 20 Mei 2025', date: '28 April 2025 — Akademik', iconClass: '!bg-blue-600/10' },
  { icon: '🏆', title: 'Pendaftaran Peserta Olimpiade Sains Nasional (OSN) 2025', desc: 'Siswa berprestasi di bidang Matematika, Fisika, Kimia, Biologi, dan Informatika dapat mendaftar.', date: '22 April 2025 — Kompetisi' },
  { icon: '🎽', title: 'Pembentukan Tim Olahraga untuk O2SN Tingkat Kabupaten', desc: 'Seleksi atlet sekolah untuk O2SN dilaksanakan 8 Mei 2025 di Lapangan SMAN 1 Selanga.', date: '15 April 2025 — Olahraga' }
];

const sosmedItems = [
  { name: 'Instagram', handle: '@sman1selanga_official', followers: '⬆ 12.4K Pengikut', icon: '📷', bgClass: 'bg-[linear-gradient(135deg,#f09433,#e6683c,#dc2743,#cc2366,#bc1888)]' },
  { name: 'Facebook', handle: 'SMAN 1 Selanga Official', followers: '⬆ 8.7K Likes', icon: '👤', bgClass: 'bg-[#1877f2]' },
  { name: 'YouTube', handle: 'SMAN 1 Selanga', followers: '⬆ 3.2K Subscriber', icon: '▶', bgClass: 'bg-[#ff0000]' },
  { name: 'Twitter / X', handle: '@SMAN1_Selanga', followers: '⬆ 2.1K Pengikut', icon: '🐦', bgClass: 'bg-[#1da1f2]' }
];
</script>

<style scoped>
.shadow-sma-shadow {
  box-shadow: 0 4px 24px rgba(26,122,191,0.12);
}
.custom-scrollbar::-webkit-scrollbar {
  @apply w-1;
}
.custom-scrollbar::-webkit-scrollbar-track {
  @apply bg-sma-abu rounded-[2px];
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  @apply bg-sma-biru-muda rounded-[2px];
}
</style>
