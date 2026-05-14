<template>
  <footer class="bg-[#050d1f] text-white/75">
    <!-- Aksen warna atas -->
    <div class="footer-strip h-1 bg-gradient-to-r from-sma-biru via-sma-biru-muda via-sma-aksen to-sma-aksen-muda"></div>

    <div class="footer-main max-w-[1200px] mx-auto p-[32px_16px_24px] md:p-[36px_16px_28px] lg:p-[48px_28px_36px] xl:p-[60px_32px_48px] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8 lg:gap-12 items-start">

      <!-- Kolom 1: Brand & Kontak -->
      <div class="footer-brand col-span-1 md:col-span-2 lg:col-span-1 grid grid-cols-1 md:grid-cols-2 lg:block gap-6 md:gap-10 lg:gap-0 items-start lg:items-stretch">
        <div class="lg:mb-0">
          <div class="logo flex items-center gap-[14px]">
            <div class="logo-icon w-[52px] h-[52px] min-w-[52px] bg-gradient-to-br from-sma-biru-muda to-sma-biru rounded-full flex items-center justify-center text-white text-xl font-bold font-poppins shrink-0">S</div>
            <div class="logo-text">
              <div class="nama text-white font-poppins text-[17px] font-bold leading-[1.1] whitespace-nowrap">SMAN 1 Selanga</div>
              <div class="tagline text-[11px] text-white/50 font-normal tracking-[.3px] whitespace-nowrap">Unggul · Berkarakter · Berprestasi</div>
            </div>
          </div>
          <p class="desc text-[12.5px] md:text-[13px] leading-[1.75] mt-3.5 text-white/55">Sekolah Menengah Atas Negeri 1 Selanga adalah lembaga pendidikan menengah unggulan di Kabupaten Aceh Barat, berkomitmen menghasilkan lulusan berakhlak mulia dan berprestasi.</p>
        </div>
        <div class="kontak lg:mt-5 mt-0">
          <div v-for="(kontak, index) in kontakItems" :key="index" class="flex gap-2.5 items-start mb-[9px] text-[12px] md:text-[12.5px] text-white/55">
            <span class="ikon shrink-0 mt-px text-[13px]">{{ kontak.icon }}</span>
            <span>{{ kontak.text }}</span>
          </div>
        </div>
      </div>

      <!-- Kolom 2: Menu Utama -->
      <div class="footer-col pb-2 md:pb-0 border-b border-white/6 md:border-b-0 last:border-b-0">
        <h5 class="text-white text-[13px] md:text-[13.5px] font-bold mb-3 md:mb-4 pb-2.5 border-b border-white/10 tracking-[.3px]">Menu Utama</h5>
        <ul class="m-0 p-0 list-none">
          <li v-for="link in menuUtama" :key="link" class="mb-[9px]">
            <a href="#" class="footer-link">{{ link }}</a>
          </li>
        </ul>
      </div>

      <!-- Kolom 3: Akademik -->
      <div class="footer-col pb-2 md:pb-0 border-b border-white/6 md:border-b-0 last:border-b-0">
        <h5 class="text-white text-[13px] md:text-[13.5px] font-bold mb-3 md:mb-4 pb-2.5 border-b border-white/10 tracking-[.3px]">Akademik</h5>
        <ul class="m-0 p-0 list-none">
          <li v-for="link in akademik" :key="link" class="mb-[9px]">
            <a href="#" class="footer-link">{{ link }}</a>
          </li>
        </ul>
      </div>

      <!-- Kolom 4: Informasi -->
      <div class="footer-col pb-2 md:pb-0 border-b border-white/6 md:border-b-0 last:border-b-0">
        <h5 class="text-white text-[13px] md:text-[13.5px] font-bold mb-3 md:mb-4 pb-2.5 border-b border-white/10 tracking-[.3px]">Informasi</h5>
        <ul class="m-0 p-0 list-none">
          <li v-for="link in informasi" :key="link.text" class="mb-[9px]">
            <router-link v-if="link.url.startsWith('/')" :to="link.url" class="footer-link">{{ link.text }}</router-link>
            <a v-else :href="link.url" class="footer-link">{{ link.text }}</a>
          </li>
        </ul>
      </div>

    </div>

    <!-- Bottom bar -->
    <div class="footer-bottom border-t border-white/7 p-4 md:p-[18px_32px] flex flex-col md:flex-row items-center justify-between gap-2 md:gap-3 text-[11px] md:text-xs text-white/35 flex-wrap">
      <span>&copy; 2025 SMAN 1 Selanga — Hak Cipta Dilindungi</span>
      <div class="footer-bottom-links flex items-center gap-3 md:gap-4 flex-wrap justify-center">
        <a href="#" class="text-white/40 no-underline transition-colors hover:text-white/70">Kebijakan Privasi</a>
        <span class="footer-bottom-sep w-px h-3 bg-white/15 inline-block"></span>
        <a href="#" class="text-white/40 no-underline transition-colors hover:text-white/70">Sitemap</a>
        <span class="footer-bottom-sep w-px h-3 bg-white/15 inline-block"></span>
        <a href="https://selanga.com" class="text-white/40 no-underline transition-colors hover:text-white/70">Selanga.com</a>
      </div>
    </div>
  </footer>
</template>

<script setup>
const kontakItems = [
  { icon: '📍', text: 'Jl. Pendidikan No. 1, Selanga, Aceh Barat 23611' },
  { icon: '📞', text: '(0651) 123-4567' },
  { icon: '✉', text: 'info@selanga.sch.id' },
  { icon: '⏰', text: 'Senin–Jumat, 07.00–16.00 WIB' }
];

const menuUtama = ['Beranda', 'Profil Sekolah', 'Visi & Misi', 'Struktur Organisasi', 'Tenaga Pendidik', 'Fasilitas'];
const akademik = ['Program Pelajaran', 'Jadwal Pelajaran', 'Kalender Akademik', 'E-Learning', 'Perpustakaan', 'Ekstrakurikuler'];
const informasi = [
  { text: 'PPDB 2025/2026', url: '/ppdb' },
  { text: 'Berita & Artikel', url: '#berita' },
  { text: 'Galeri Foto', url: '#gallery' },
  { text: 'Agenda Sekolah', url: '#agenda' },
  { text: 'Prestasi', url: '#prestasi' },
  { text: 'Kontak Kami', url: '#' }
];
</script>

<style scoped>
.footer-link {
  @apply text-white/55 md:text-[12.5px] lg:text-[13px] no-underline transition-all inline-flex items-center gap-[7px] hover:text-sma-aksen-muda hover:pl-1;
}
.footer-link::before {
  content: '';
  @apply w-[5px] h-[5px] rounded-full bg-sma-biru-muda/40 shrink-0 transition-colors;
}
.footer-link:hover::before {
  @apply bg-sma-aksen;
}
</style>
