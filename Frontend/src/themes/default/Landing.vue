<script setup lang="ts">
import LoadingScreen from '@/components/LoadingScreen.vue';
import { animateCounter, useScrollReveal } from '@/composables/useScrollReveal';
import { nextTick, onMounted, onUnmounted, ref } from 'vue';
import { API_URL } from '@/config/config';
import { useSekolahStore } from '@/stores/sekolahStore';

const sekolahStore = useSekolahStore();
const isScrolled = ref(false);
const isMobileMenuOpen = ref(false);

const handleScroll = () => {
  isScrolled.value = window.scrollY > 80;
};

const toggleMenu = () => {
  isMobileMenuOpen.value = !isMobileMenuOpen.value;
};

useScrollReveal();

const statsRow = ref<HTMLElement | null>(null);
let statsAnimated = false;

onMounted(() => {
  window.addEventListener('scroll', handleScroll);
  nextTick(() => {
    if (statsRow.value) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && !statsAnimated) {
              statsAnimated = true;
              const counters = statsRow.value?.querySelectorAll('[data-counter]');
              counters?.forEach((el) => {
                const target = (el as HTMLElement).dataset.counter || '';
                animateCounter(el as HTMLElement, target, 2000);
              });
              observer.disconnect();
            }
          });
        },
        { threshold: 0.3 },
      );
      observer.observe(statsRow.value);
    }
  });
});

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll);
});

const gurus = [
  {
    name: 'Ibu Sari Dewi, S.Pd',
    role: 'Teknik Komputer & Jaringan',
    img: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&q=80',
  },
  {
    name: 'Bapak Rudi Hartono, M.Pd',
    role: 'Akuntansi & Keuangan',
    img: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&q=80',
  },
  {
    name: 'Ibu Nurul Hasanah, S.Pd',
    role: 'Otomatisasi Perkantoran',
    img: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=400&q=80',
  },
  {
    name: 'Bapak Faisal Maulana, S.Kom',
    role: 'Bisnis Daring & Pemasaran',
    img: 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=400&q=80',
  },
];

const facilities = [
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
];

const testimonials = [
  {
    name: 'Ibu Fitriani',
    role: 'Orang Tua Siswa Kelas XI',
    content:
      '"SMKN 1 Karang Baru benar-benar mengubah cara pandang anak saya tentang pendidikan. Guru-gurunya sangat peduli dan program keahliannya sangat relevan dengan kebutuhan kerja. Pilihan terbaik untuk putra-putri kita!"',
    img: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&q=80',
    dark: true,
  },
  {
    name: 'Rizky Pratama',
    role: 'Alumni TKJ, Lulus 2024',
    content:
      '"Di sini saya belajar bukan hanya teori, tapi langsung praktek. Jurusan TKJ-nya keren banget, ada lab komputer lengkap. Setelah lulus saya langsung dapat kerja di perusahaan IT berkat ilmu dari sini!"',
    img: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&q=80',
    dark: false,
  },
  {
    name: 'Bapak Hendra',
    role: 'Orang Tua Siswa Kelas X',
    content:
      '"Sebagai orang tua, saya sangat puas dengan pembinaan karakter di sekolah ini. Anak saya tumbuh jadi pribadi yang mandiri, disiplin, dan punya skill nyata. Terima kasih SMKN 1 Karang Baru!"',
    img: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&q=80',
    dark: false,
  },
];
</script>

<template>
  <div class="bg-white text-gray-800 font-body transition-all duration-500 overflow-x-hidden">
    <LoadingScreen
      :appName="`${sekolahStore.pageMeta.title}`"
      subLabel="Portal Sekolah"
      :logo="`${sekolahStore.pageMeta.logo}`"
      :alt_logo="`${sekolahStore.pageMeta.alt_logo}`"
    />
    <!-- NAVBAR -->
    <nav
      id="navbar"
      class="fixed top-0 w-full z-50 transition-all duration-300 py-4 px-6 lg:px-16"
      :class="{ 'nav-scrolled py-3': isScrolled }"
    >
      <div class="max-w-7xl mx-auto flex items-center justify-between">
        <!-- Logo -->
        <router-link to="/" class="flex items-center gap-2 group">
          <div class="w-9 h-9 rounded-lg flex items-center justify-center transition-all">
            <img
              :src="API_URL + `/public/sekolah/icon/${sekolahStore.pageMeta?.icon}`"
              :alt="`${sekolahStore.pageMeta?.title}`"
              class="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
            />
          </div>
          <span
            class="font-display font-bold text-xl tracking-tight transition-colors"
            :class="isScrolled ? 'text-[#0f2155]' : 'text-white'"
          >
            {{ sekolahStore.pageMeta?.title }}
          </span>
        </router-link>
        <!-- Desktop Menu -->
        <div class="hidden lg:flex items-center gap-8">
          <a
            href="#tentang"
            class="nav-link text-sm font-bold transition-colors"
            :class="
              isScrolled ? 'text-gray-600 hover:text-blue-600' : 'text-white/90 hover:text-white'
            "
            >Tentang</a
          >
          <a
            href="#jurusan"
            class="nav-link text-sm font-bold transition-colors"
            :class="
              isScrolled ? 'text-gray-600 hover:text-blue-600' : 'text-white/90 hover:text-white'
            "
            >Jurusan</a
          >
          <a
            href="#guru"
            class="nav-link text-sm font-bold transition-colors"
            :class="
              isScrolled ? 'text-gray-600 hover:text-blue-600' : 'text-white/90 hover:text-white'
            "
            >Guru</a
          >
          <a
            href="#fasilitas"
            class="nav-link text-sm font-bold transition-colors"
            :class="
              isScrolled ? 'text-gray-600 hover:text-blue-600' : 'text-white/90 hover:text-white'
            "
            >Fasilitas</a
          >
          <a
            href="#kontak"
            class="nav-link text-sm font-bold transition-colors"
            :class="
              isScrolled ? 'text-gray-600 hover:text-blue-600' : 'text-white/90 hover:text-white'
            "
            >Kontak</a
          >
          <router-link
            :to="`${sekolahStore.pageMeta.loginLink}`"
            class="font-bold text-sm px-6 py-2.5 rounded-xl transition-all shadow-sm flex items-center gap-2"
            :class="
              isScrolled
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-white text-blue-700 hover:bg-blue-50'
            "
          >
            Masuk Portal
          </router-link>
        </div>
        <!-- Mobile Toggle -->
        <button
          @click="toggleMenu"
          class="lg:hidden p-2 transition-colors"
          :class="isScrolled ? 'text-[#0f2155]' : 'text-white'"
          aria-label="Toggle menu"
        >
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
        </button>
      </div>
      <!-- Mobile Menu -->
      <div v-if="isMobileMenuOpen" class="lg:hidden mt-4 bg-white rounded-2xl shadow-xl p-5 mx-0">
        <a
          href="#tentang"
          class="block py-2.5 text-gray-700 font-bold text-sm border-b border-gray-100"
          @click="toggleMenu"
          >Tentang</a
        >
        <a
          href="#jurusan"
          class="block py-2.5 text-gray-700 font-bold text-sm border-b border-gray-100"
          @click="toggleMenu"
          >Jurusan</a
        >
        <a
          href="#guru"
          class="block py-2.5 text-gray-700 font-bold text-sm border-b border-gray-100"
          @click="toggleMenu"
          >Guru</a
        >
        <a
          href="#fasilitas"
          class="block py-2.5 text-gray-700 font-bold text-sm border-b border-gray-100"
          @click="toggleMenu"
          >Fasilitas</a
        >
        <a href="#kontak" class="block py-2.5 text-gray-700 font-bold text-sm" @click="toggleMenu"
          >Kontak</a
        >
        <router-link
          to="/login"
          class="mt-4 block bg-blue-600 text-white text-center font-bold text-sm px-5 py-3 rounded-xl hover:bg-blue-700"
          @click="toggleMenu"
          >Masuk Portal</router-link
        >
      </div>
    </nav>

    <!-- HERO -->
    <section class="hero-bg min-h-screen flex items-center relative overflow-hidden pt-20">
      <div class="absolute inset-0 dot-pattern opacity-10"></div>
      <div class="absolute -top-20 -right-20 w-96 h-96 bg-blue-500/30 rounded-full blur-3xl"></div>
      <div class="absolute bottom-0 -left-20 w-72 h-72 bg-blue-900/40 rounded-full blur-3xl"></div>
      <div class="max-w-7xl mx-auto px-6 lg:px-16 w-full py-20 relative z-10">
        <div class="grid lg:grid-cols-2 gap-12 items-center">
          <!-- Text -->
          <div>
            <div
              class="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 text-white text-xs font-bold px-4 py-2 rounded-full mb-6 fade-up"
            >
              <span class="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
              Penerimaan Peserta Didik Baru 2025–2026 Dibuka
            </div>
            <h1
              class="font-display text-5xl lg:text-6xl xl:text-7xl text-white leading-tight mb-6 fade-up-2 font-black"
            >
              Tempat<br /><span class="text-blue-200">Generasi Unggul</span><br />Ditempa.
            </h1>
            <p class="text-blue-100 text-lg leading-relaxed mb-8 max-w-md fade-up-3 font-medium">
              SMK Negeri 1 Karang Baru hadir untuk mencetak lulusan berkarakter, terampil, dan siap
              kerja demi membangun Aceh Tamiang yang lebih maju.
            </p>
            <div class="flex flex-wrap gap-4 fade-up-4">
              <router-link
                to="/login"
                class="bg-white text-blue-700 font-bold px-7 py-3.5 rounded-xl hover:bg-blue-50 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5"
              >
                Daftar Sekarang
              </router-link>
              <a
                href="#tentang"
                class="border-2 border-white/40 text-white font-bold px-7 py-3.5 rounded-xl hover:border-white hover:bg-white/10 transition-all backdrop-blur-sm"
              >
                Pelajari Lebih Lanjut
              </a>
            </div>
            <!-- Stats -->
            <div
              ref="statsRow"
              class="grid grid-cols-3 gap-6 mt-14 pt-10 border-t border-white/20 fade-up-4"
            >
              <div>
                <div class="font-display text-3xl text-white font-black" data-counter="95%">0</div>
                <div class="text-blue-200 text-sm mt-1 font-bold">Lulusan</div>
              </div>
              <div>
                <div class="font-display text-3xl text-white font-black" data-counter="80+">0</div>
                <div class="text-blue-200 text-sm mt-1 font-bold">Pendidik</div>
              </div>
              <div>
                <div class="font-display text-3xl text-white font-black" data-counter="20th">0</div>
                <div class="text-blue-200 text-sm mt-1 font-bold">Berkarya</div>
              </div>
            </div>
          </div>

          <!-- Image/Feature -->
          <div class="relative fade-up-4 group">
            <div class="relative rounded-3xl overflow-hidden shadow-2xl border border-white/10">
              <img
                src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1600&q=80"
                alt="School Environment"
                class="w-full h-[500px] object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div
                class="absolute inset-0 bg-gradient-to-t from-[#0f2155]/60 via-transparent to-transparent"
              ></div>
            </div>
            <!-- Floating badge -->
            <div
              class="absolute -bottom-5 -left-5 bg-white rounded-2xl shadow-xl p-4 flex items-center gap-3 animate-bounce-slow"
            >
              <div
                class="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center text-blue-600"
              >
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                  />
                </svg>
              </div>
              <div>
                <div class="font-bold text-[#0f2155] text-sm">Terakreditasi A</div>
                <div class="text-gray-400 text-xs font-medium">Standar Nasional</div>
              </div>
            </div>
            <div
              class="absolute -top-5 -right-5 bg-blue-600 rounded-2xl shadow-xl p-4 text-white text-center"
            >
              <div class="font-display font-black text-2xl">4.8</div>
              <div class="text-blue-200 text-xs mt-0.5 font-bold">Rating</div>
              <div class="flex gap-0.5 mt-1 text-yellow-400">★★★★★</div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- TENTANG KAMI -->
    <section id="tentang" class="py-24 px-6 lg:px-16 bg-white overflow-hidden" data-reveal>
      <div class="max-w-7xl mx-auto">
        <div class="grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <div
              class="inline-block bg-blue-50 text-blue-700 text-xs font-black px-4 py-2 rounded-full mb-4 uppercase tracking-wider"
            >
              Tentang Kami
            </div>
            <h2
              class="font-display text-4xl lg:text-5xl text-[#0f2155] leading-tight mb-6 section-line font-black"
            >
              Berdiri & Mengabdi untuk Aceh Tamiang
            </h2>
            <p class="text-gray-500 leading-relaxed mb-5 font-medium">
              SMK Negeri 1 Karang Baru adalah sekolah menengah kejuruan unggulan di Kabupaten Aceh
              Tamiang yang berkomitmen mencetak lulusan berkualitas, berkarakter Islami, dan siap
              menghadapi dunia kerja maupun pendidikan tinggi.
            </p>
            <p class="text-gray-500 leading-relaxed mb-8 font-medium">
              Dengan tenaga pendidik profesional dan fasilitas modern, kami menciptakan lingkungan
              belajar yang kondusif agar setiap siswa dapat mengembangkan potensi terbaik mereka dan
              berkontribusi bagi masyarakat.
            </p>
            <a
              href="#jurusan"
              class="inline-flex items-center gap-2 bg-blue-600 text-white font-bold px-6 py-3.5 rounded-xl hover:bg-blue-700 transition-all hover:-translate-y-0.5 shadow-lg shadow-blue-200"
            >
              Lihat Jurusan
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2.5"
                  d="M17 8l4 4m0 0l-4 4m4-4H3"
                />
              </svg>
            </a>
          </div>

          <!-- Feature Cards Grid -->
          <div class="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-4">
            <div class="bg-blue-600 rounded-2xl p-6 text-white card-hover">
              <div class="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center mb-4">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                </svg>
              </div>
              <h3 class="font-black text-lg mb-2">Guru Berpengalaman</h3>
              <p class="text-blue-100 text-sm leading-relaxed font-medium">
                80+ pendidik bersertifikat dengan pengalaman mengajar bertahun-tahun.
              </p>
            </div>
            <div class="bg-white border-2 border-gray-100 rounded-2xl p-6 shadow-sm card-hover">
              <div
                class="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mb-4 text-blue-600"
              >
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                  />
                </svg>
              </div>
              <h3 class="font-black text-lg mb-2 text-[#0f2155]">Fasilitas Modern</h3>
              <p class="text-gray-500 text-sm leading-relaxed font-medium">
                Laboratorium, perpustakaan, dan aula lengkap untuk mendukung kegiatan belajar.
              </p>
            </div>
            <div class="bg-white border-2 border-gray-100 rounded-2xl p-6 shadow-sm card-hover">
              <div
                class="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mb-4 text-blue-600"
              >
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"
                  />
                </svg>
              </div>
              <h3 class="font-black text-lg mb-2 text-[#0f2155]">Prestasi Gemilang</h3>
              <p class="text-gray-500 text-sm leading-relaxed font-medium">
                Terakreditasi A dengan berbagai penghargaan tingkat kabupaten dan provinsi.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- JURUSAN -->
    <section id="jurusan" class="py-24 px-6 lg:px-16 bg-gray-50" data-reveal>
      <div class="max-w-7xl mx-auto">
        <div class="text-center mb-14">
          <div
            class="inline-block bg-blue-50 text-blue-700 text-xs font-black px-4 py-2 rounded-full mb-4 uppercase tracking-wider"
          >
            Jurusan
          </div>
          <h2 class="font-display text-4xl lg:text-5xl text-[#0f2155] mb-4 font-black">
            Jurusan yang Kami Tawarkan
          </h2>
          <p class="text-gray-500 max-w-xl mx-auto font-medium">
            Kurikulum berbasis kompetensi yang dirancang untuk menghasilkan lulusan siap kerja dan
            berdaya saing tinggi.
          </p>
        </div>

        <div class="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          <!-- TKJ -->
          <div class="bg-white rounded-2xl p-7 card-hover shadow-sm border border-gray-100 group">
            <div
              class="w-14 h-14 bg-blue-50 group-hover:bg-blue-600 rounded-2xl flex items-center justify-center mb-5 transition-colors text-blue-600 group-hover:text-white"
            >
              <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2.5"
                  d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17H3a2 2 0 01-2-2V5a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2h-2M12 12v.01"
                />
              </svg>
            </div>
            <h3 class="font-black text-[#0f2155] text-lg mb-2">Teknik Komputer & Jaringan</h3>
            <p class="text-gray-500 text-sm leading-relaxed font-medium">
              Instalasi jaringan, keamanan siber, dan pemeliharaan perangkat komputer.
            </p>
            <a
              href="#"
              class="inline-flex items-center gap-1 text-blue-600 text-sm font-bold mt-4 hover:gap-2 transition-all"
              >Selengkapnya
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2.5"
                  d="M17 8l4 4m0 0l-4 4m4-4H3"
                /></svg
            ></a>
          </div>

          <!-- AKL -->
          <div class="bg-blue-600 rounded-2xl p-7 card-hover shadow-xl shadow-blue-200 text-white">
            <div class="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center mb-5">
              <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2.5"
                  d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"
                />
              </svg>
            </div>
            <h3 class="font-black text-white text-lg mb-2">Akuntansi & Keuangan</h3>
            <p class="text-blue-100 text-sm leading-relaxed font-medium">
              Pembukuan, perpajakan, dan manajemen keuangan berbasis teknologi.
            </p>
            <a
              href="#"
              class="inline-flex items-center gap-1 text-white text-sm font-bold mt-4 hover:gap-2 transition-all"
              >Selengkapnya
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2.5"
                  d="M17 8l4 4m0 0l-4 4m4-4H3"
                /></svg
            ></a>
          </div>

          <!-- OTKP -->
          <div class="bg-white rounded-2xl p-7 card-hover shadow-sm border border-gray-100 group">
            <div
              class="w-14 h-14 bg-blue-50 group-hover:bg-blue-600 rounded-2xl flex items-center justify-center mb-5 transition-colors text-blue-600 group-hover:text-white"
            >
              <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2.5"
                  d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                />
              </svg>
            </div>
            <h3 class="font-black text-[#0f2155] text-lg mb-2">Otomatisasi Perkantoran</h3>
            <p class="text-gray-500 text-sm leading-relaxed font-medium">
              Administrasi perkantoran, korespondensi, dan manajemen arsip modern.
            </p>
            <a
              href="#"
              class="inline-flex items-center gap-1 text-blue-600 text-sm font-bold mt-4 hover:gap-2 transition-all"
              >Selengkapnya
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2.5"
                  d="M17 8l4 4m0 0l-4 4m4-4H3"
                /></svg
            ></a>
          </div>

          <!-- BDP -->
          <div class="bg-white rounded-2xl p-7 card-hover shadow-sm border border-gray-100 group">
            <div
              class="w-14 h-14 bg-blue-50 group-hover:bg-blue-600 rounded-2xl flex items-center justify-center mb-5 transition-colors text-blue-600 group-hover:text-white"
            >
              <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2.5"
                  d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
                />
              </svg>
            </div>
            <h3 class="font-black text-[#0f2155] text-lg mb-2">Bisnis Daring & Pemasaran</h3>
            <p class="text-gray-500 text-sm leading-relaxed font-medium">
              Pemasaran digital, e-commerce, dan strategi bisnis di era modern.
            </p>
            <a
              href="#"
              class="inline-flex items-center gap-1 text-blue-600 text-sm font-bold mt-4 hover:gap-2 transition-all"
              >Selengkapnya
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2.5"
                  d="M17 8l4 4m0 0l-4 4m4-4H3"
                /></svg
            ></a>
          </div>
        </div>
      </div>
    </section>

    <!-- TIM PENGAJAR -->
    <section id="guru" class="py-24 px-6 lg:px-16 bg-white overflow-hidden" data-reveal>
      <div class="max-w-7xl mx-auto">
        <div class="text-center mb-14">
          <div
            class="inline-block bg-blue-50 text-blue-700 text-xs font-black px-4 py-2 rounded-full mb-4 uppercase tracking-wider"
          >
            Tim Pengajar
          </div>
          <h2 class="font-display text-4xl lg:text-5xl text-[#0f2155] mb-4 font-black">
            Kenali Guru-Guru Kami
          </h2>
          <p class="text-gray-500 max-w-xl mx-auto font-medium">
            Pendidik yang berdedikasi dan profesional dalam membimbing setiap siswa menuju prestasi
            terbaik.
          </p>
        </div>

        <div class="grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div v-for="guru in gurus" :key="guru.name" class="group text-center">
            <div class="relative overflow-hidden rounded-3xl mb-5 shadow-sm border border-gray-100">
              <img
                :src="guru.img"
                :alt="guru.name"
                class="w-full h-80 object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div
                class="absolute inset-0 bg-gradient-to-t from-blue-900/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center p-6"
              >
                <div class="flex gap-3">
                  <a
                    href="#"
                    class="w-10 h-10 bg-white/20 backdrop-blur-md rounded-xl flex items-center justify-center text-white hover:bg-blue-600 transition-all font-bold text-xs"
                    >IG</a
                  >
                  <a
                    href="#"
                    class="w-10 h-10 bg-white/20 backdrop-blur-md rounded-xl flex items-center justify-center text-white hover:bg-blue-600 transition-all font-bold text-xs"
                    >FB</a
                  >
                </div>
              </div>
            </div>
            <h3 class="font-black text-[#0f2155] text-lg">{{ guru.name }}</h3>
            <p class="text-blue-600 text-sm font-bold mt-1">{{ guru.role }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- FASILITAS -->
    <section id="fasilitas" class="py-24 px-6 lg:px-16 bg-gray-50" data-reveal>
      <div class="max-w-7xl mx-auto">
        <div class="text-center mb-14">
          <div
            class="inline-block bg-blue-50 text-blue-700 text-xs font-black px-4 py-2 rounded-full mb-4 uppercase tracking-wider"
          >
            Fasilitas
          </div>
          <h2 class="font-display text-4xl lg:text-5xl text-[#0f2155] mb-4 font-black">
            Fasilitas Unggulan Kami
          </h2>
          <p class="text-gray-500 max-w-xl mx-auto font-medium">
            Lingkungan belajar yang lengkap dan nyaman untuk mendukung pengembangan potensi setiap
            siswa.
          </p>
        </div>

        <div class="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <div
            v-for="fac in facilities"
            :key="fac.name"
            :class="[
              'overflow-hidden rounded-3xl shadow-sm group border border-gray-200',
              fac.span,
            ]"
          >
            <img
              :src="fac.img"
              :alt="fac.name"
              class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000"
              :class="fac.span ? 'min-h-[300px]' : 'h-56'"
            />
          </div>
        </div>
      </div>
    </section>

    <!-- TESTIMONI -->
    <section id="testimoni" class="py-24 px-6 lg:px-16 bg-white overflow-hidden" data-reveal>
      <div class="max-w-7xl mx-auto">
        <div class="text-center mb-14">
          <div
            class="inline-block bg-blue-50 text-blue-700 text-xs font-black px-4 py-2 rounded-full mb-4 uppercase tracking-wider"
          >
            Testimoni
          </div>
          <h2 class="font-display text-4xl lg:text-5xl text-[#0f2155] mb-4 font-black">
            Kata Mereka
          </h2>
          <p class="text-gray-500 max-w-xl mx-auto font-medium">
            Cerita nyata dari siswa dan orang tua yang telah mempercayakan pendidikan kepada SMKN 1
            Karang Baru.
          </p>
        </div>

        <div class="grid md:grid-cols-3 gap-8">
          <div
            v-for="testi in testimonials"
            :key="testi.name"
            class="rounded-3xl p-8 card-hover transition-all"
            :class="
              testi.dark
                ? 'bg-blue-600 text-white shadow-xl shadow-blue-200'
                : 'bg-white border-2 border-gray-100 text-gray-800'
            "
          >
            <div
              class="flex gap-1 mb-6"
              :class="testi.dark ? 'text-yellow-300' : 'text-yellow-400'"
            >
              ★★★★★
            </div>
            <p
              class="leading-relaxed mb-8 font-medium italic"
              :class="testi.dark ? 'text-blue-50' : 'text-gray-500'"
            >
              {{ testi.content }}
            </p>
            <div class="flex items-center gap-4">
              <img
                :src="testi.img"
                :alt="testi.name"
                class="w-12 h-12 rounded-full object-cover border-2"
                :class="testi.dark ? 'border-white/40' : 'border-blue-100'"
              />
              <div>
                <div class="font-black">{{ testi.name }}</div>
                <div
                  class="text-xs font-bold"
                  :class="testi.dark ? 'text-blue-200' : 'text-blue-600'"
                >
                  {{ testi.role }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- HUBUNGI KAMI -->
    <section id="kontak" class="py-24 px-6 lg:px-16 bg-gray-50 section-divider" data-reveal>
      <div class="max-w-7xl mx-auto">
        <div class="grid lg:grid-cols-2 gap-16 items-start">
          <!-- Info -->
          <div class="fade-up">
            <div
              class="inline-block bg-blue-50 text-blue-700 text-xs font-black px-4 py-2 rounded-full mb-4 uppercase tracking-wider"
            >
              Hubungi Kami
            </div>
            <h2
              class="font-display text-4xl lg:text-5xl text-[#0f2155] mb-6 font-black leading-tight"
            >
              Ayo Hubungi Kami
            </h2>
            <p class="text-gray-500 leading-relaxed mb-10 font-medium text-lg">
              Ada pertanyaan seputar pendaftaran atau ingin berkunjung langsung ke sekolah kami?
              Kami siap membantu Anda.
            </p>

            <div class="space-y-6">
              <div class="flex items-start gap-5">
                <div
                  class="w-14 h-14 bg-blue-100 rounded-2xl flex items-center justify-center flex-shrink-0 text-blue-600 shadow-sm"
                >
                  <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2.5"
                      d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                    />
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2.5"
                      d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                  </svg>
                </div>
                <div>
                  <div class="font-black text-[#0f2155] text-lg mb-1">Lokasi Kampus</div>
                  <div class="text-gray-500 font-medium">
                    Jl. Pendidikan No. 1, Karang Baru, Aceh Tamiang, Aceh
                  </div>
                </div>
              </div>
              <div class="flex items-start gap-5">
                <div
                  class="w-14 h-14 bg-blue-100 rounded-2xl flex items-center justify-center flex-shrink-0 text-blue-600 shadow-sm"
                >
                  <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2.5"
                      d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                    />
                  </svg>
                </div>
                <div>
                  <div class="font-black text-[#0f2155] text-lg mb-1">Layanan Telepon</div>
                  <div class="text-gray-500 font-medium">(0641) 123456</div>
                </div>
              </div>
              <div class="flex items-start gap-5">
                <div
                  class="w-14 h-14 bg-blue-100 rounded-2xl flex items-center justify-center flex-shrink-0 text-blue-600 shadow-sm"
                >
                  <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2.5"
                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                </div>
                <div>
                  <div class="font-black text-[#0f2155] text-lg mb-1">Email Resmi</div>
                  <div class="text-gray-500 font-medium">smkn1karangbaru@aceh.sch.id</div>
                </div>
              </div>
            </div>
          </div>

          <!-- Form -->
          <div
            class="bg-white rounded-[2.5rem] shadow-2xl shadow-blue-900/5 border border-gray-100 p-10 fade-up-2"
          >
            <h3 class="font-black text-[#0f2155] text-2xl mb-8">Kirim Pesan Cepat</h3>
            <form action="#" class="space-y-6">
              <div class="space-y-2">
                <label class="block text-sm font-bold text-gray-700 ml-1">Nama Lengkap</label>
                <input
                  type="text"
                  placeholder="Masukkan nama Anda"
                  class="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl px-5 py-4 text-sm focus:outline-none focus:border-blue-600 focus:bg-white transition-all font-medium"
                />
              </div>
              <div class="space-y-2">
                <label class="block text-sm font-bold text-gray-700 ml-1">Email Aktif</label>
                <input
                  type="email"
                  placeholder="email@anda.com"
                  class="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl px-5 py-4 text-sm focus:outline-none focus:border-blue-600 focus:bg-white transition-all font-medium"
                />
              </div>
              <div class="space-y-2">
                <label class="block text-sm font-bold text-gray-700 ml-1">Isi Pesan</label>
                <textarea
                  rows="4"
                  placeholder="Tuliskan pertanyaan Anda di sini..."
                  class="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl px-5 py-4 text-sm focus:outline-none focus:border-blue-600 focus:bg-white transition-all font-medium resize-none"
                ></textarea>
              </div>
              <button
                type="submit"
                class="w-full bg-gradient-to-r from-blue-700 to-blue-600 text-white font-black py-4.5 rounded-2xl hover:shadow-xl shadow-blue-200 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                Kirim Pesan Sekarang
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>

    <!-- FOOTER -->
    <footer class="bg-[#0f2155] text-white py-20 px-6 lg:px-16 border-t border-white/5">
      <div class="max-w-7xl mx-auto">
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-12 mb-20">
          <div class="col-span-2 lg:col-span-1">
            <div class="flex items-center gap-3 mb-6">
              <div
                class="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-600/20"
              >
                <span class="font-display font-bold text-xl">S</span>
              </div>
              <span class="font-display font-bold text-2xl tracking-tight leading-none"
                >SMKN 1 Karang Baru</span
              >
            </div>
            <p class="text-blue-200/60 max-w-sm mb-8 font-medium leading-relaxed">
              Mencetak generasi terampil, berkarakter, dan berdaya saing tinggi untuk Aceh Tamiang
              yang lebih maju dan berdaya.
            </p>
            <div class="flex gap-3">
              <a
                href="#"
                class="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center hover:bg-blue-600 transition-all font-black text-xs"
                >FB</a
              >
              <a
                href="#"
                class="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center hover:bg-blue-600 transition-all font-black text-xs"
                >IG</a
              >
              <a
                href="#"
                class="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center hover:bg-blue-600 transition-all font-black text-xs"
                >YT</a
              >
            </div>
          </div>
          <div>
            <h4 class="font-black text-sm uppercase tracking-widest mb-8 text-blue-200/50">
              Tautan Cepat
            </h4>
            <ul class="space-y-4 text-blue-100 font-bold text-sm">
              <li>
                <a
                  href="#tentang"
                  class="hover:text-white transition-all inline-block hover:translate-x-1"
                  >Tentang Kami</a
                >
              </li>
              <li>
                <a
                  href="#jurusan"
                  class="hover:text-white transition-all inline-block hover:translate-x-1"
                  >Jurusan Unggulan</a
                >
              </li>
              <li>
                <a
                  href="#guru"
                  class="hover:text-white transition-all inline-block hover:translate-x-1"
                  >Tenaga Pengajar</a
                >
              </li>
              <li>
                <a
                  href="#fasilitas"
                  class="hover:text-white transition-all inline-block hover:translate-x-1"
                  >Fasilitas Sekolah</a
                >
              </li>
              <li>
                <a
                  href="#kontak"
                  class="hover:text-white transition-all inline-block hover:translate-x-1"
                  >Hubungi Kami</a
                >
              </li>
            </ul>
          </div>
          <div>
            <h4 class="font-black text-sm uppercase tracking-widest mb-8 text-blue-200/50">
              Program Ahli
            </h4>
            <ul class="space-y-4 text-blue-100 font-bold text-sm">
              <li><a href="#" class="hover:text-white transition-all">TKJ (Komputer)</a></li>
              <li><a href="#" class="hover:text-white transition-all">AKL (Akuntansi)</a></li>
              <li><a href="#" class="hover:text-white transition-all">OTKP (Perkantoran)</a></li>
              <li>
                <a href="#" class="hover:text-white transition-all">BDP (Bisnis/Pemasaran)</a>
              </li>
            </ul>
          </div>
          <div>
            <h4 class="font-black text-sm uppercase tracking-widest mb-8 text-blue-200/50">
              Info Kontak
            </h4>
            <div class="space-y-4 text-blue-100 font-bold text-sm">
              <p>Jl. Pendidikan No. 1</p>
              <p>Karang Baru, Aceh Tamiang</p>
              <p>(0641) 123456</p>
              <p class="text-blue-300">smkn1karangbaru@aceh.sch.id</p>
            </div>
          </div>
        </div>
        <div
          class="pt-10 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6 text-[11px] font-black text-blue-200/20 uppercase tracking-[0.2em]"
        >
          <p>© 2025 SMKN 1 KARANG BARU. HAK CIPTA DILINDUNGI.</p>
          <div class="flex gap-8">
            <a href="#" class="hover:text-white transition-colors">PRIVACY POLICY</a>
            <a href="#" class="hover:text-white transition-colors">TERMS & CONDITIONS</a>
          </div>
        </div>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.font-display {
  font-family: 'Playfair Display', serif;
}

.font-body {
  font-family: 'DM Sans', sans-serif;
}

.hero-bg {
  background: linear-gradient(135deg, #0f2155 0%, #1d4ed8 50%, #2563eb 100%);
}

.card-hover {
  transition:
    transform 0.4s cubic-bezier(0.4, 0, 0.2, 1),
    box-shadow 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.card-hover:hover {
  transform: translateY(-8px);
  box-shadow: 0 30px 60px rgba(15, 33, 85, 0.12);
}

.nav-scrolled {
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(15px);
  box-shadow: 0 4px 30px rgba(0, 0, 0, 0.05);
}

@keyframes fadeUp {
  from {
    opacity: 0;
    transform: translateY(40px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.fade-up {
  animation: fadeUp 0.8s cubic-bezier(0.4, 0, 0.2, 1) forwards;
}
.fade-up-2 {
  animation: fadeUp 0.8s cubic-bezier(0.4, 0, 0.2, 1) 0.15s forwards;
  opacity: 0;
}
.fade-up-3 {
  animation: fadeUp 0.8s cubic-bezier(0.4, 0, 0.2, 1) 0.3s forwards;
  opacity: 0;
}
.fade-up-4 {
  animation: fadeUp 0.8s cubic-bezier(0.4, 0, 0.2, 1) 0.45s forwards;
  opacity: 0;
}

.dot-pattern {
  background-image: radial-gradient(circle, #bfdbfe 1.5px, transparent 1.5px);
  background-size: 30px 30px;
}

.section-line::after {
  content: '';
  display: block;
  width: 60px;
  height: 4px;
  background: #2563eb;
  border-radius: 2px;
  margin-top: 15px;
}

@keyframes bounce-slow {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-12px);
  }
}

.animate-bounce-slow {
  animation: bounce-slow 4s infinite ease-in-out;
}

/* Scroll reveal animations */
[data-reveal] {
  opacity: 0;
  transform: translateY(40px);
  transition:
    opacity 0.8s cubic-bezier(0.4, 0, 0.2, 1),
    transform 0.8s cubic-bezier(0.4, 0, 0.2, 1);
}
[data-reveal].revealed {
  opacity: 1;
  transform: translateY(0);
}
</style>
