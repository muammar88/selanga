<script setup lang="ts">
import superadminDashboard from '@/assets/images/modules/administrator/superadmin_dashboard.png';
import LoadingScreen from '@/components/LoadingScreen.vue';
import { animateCounter, useScrollReveal } from '@/composables/useScrollReveal';
import { nextTick, onMounted, onUnmounted, ref } from 'vue';
import { useHead } from '@vueuse/head';

// clearPageMeta
import { useSekolahStore } from '@/stores/sekolahStore';

const sekolahStore = useSekolahStore();

const isScrolled = ref(false);
const isMobileMenuOpen = ref(false);
const activeFaq = ref<number | null>(null);

const handleScroll = () => {
  isScrolled.value = window.scrollY > 50;
};

const toggleMenu = () => {
  isMobileMenuOpen.value = !isMobileMenuOpen.value;
};

const toggleFaq = (i: number) => {
  activeFaq.value = activeFaq.value === i ? null : i;
};

// Scroll reveal for all sections
useScrollReveal();

// Stats counter animation via IntersectionObserver
const statsRow = ref<HTMLElement | null>(null);
let statsAnimated = false;

useHead({
  title: 'Selanga - Aplikasi SaaS Manajemen Sekolah',
  link: [
    {
      rel: 'icon',
      type: 'image/x-icon',
      href: '/favicon.ico',
    },
    {
      rel: 'canonical',
      href: 'https://selanga.com',
    },
  ],
  meta: [
    {
      name: 'description',
      content:
        'Selanga adalah aplikasi SaaS manajemen sekolah untuk membantu administrasi sekolah, pengelolaan siswa, guru, akademik, dan laporan secara digital.',
    },
    {
      name: 'keywords',
      content:
        'Selanga, aplikasi sekolah, sistem informasi sekolah, manajemen sekolah, aplikasi pendidikan, software sekolah, SaaS sekolah, sistem akademik',
    },
    {
      name: 'author',
      content: 'Selanga',
    },
    {
      name: 'robots',
      content: 'index, follow',
    },
    {
      name: 'viewport',
      content: 'width=device-width, initial-scale=1',
    },
    {
      name: 'theme-color',
      content: '#1b45bd',
    },
    {
      property: 'og:title',
      content: 'Selanga - Aplikasi SaaS Manajemen Sekolah',
    },
    {
      property: 'og:description',
      content:
        'Platform SaaS untuk membantu sekolah mengelola data siswa, guru, akademik, dan administrasi secara modern dan efisien.',
    },
    {
      property: 'og:type',
      content: 'website',
    },
    {
      property: 'og:url',
      content: 'https://selanga.com',
    },
    {
      property: 'og:site_name',
      content: 'Selanga',
    },
    {
      property: 'og:image',
      content: 'https://selanga.com/og-image.png',
    },
    {
      name: 'twitter:card',
      content: 'summary_large_image',
    },
    {
      name: 'twitter:title',
      content: 'Selanga - Aplikasi SaaS Manajemen Sekolah',
    },
    {
      name: 'twitter:description',
      content:
        'Aplikasi SaaS untuk manajemen sekolah modern: siswa, guru, akademik, dan administrasi dalam satu platform.',
    },
    {
      name: 'twitter:image',
      content: 'https://selanga.com/og-image.png',
    },
  ],
});

onMounted(() => {
  sekolahStore.adminPageMeta();
  window.addEventListener('scroll', handleScroll);

  // Observe stats row for counter animation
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

const features = [
  {
    icon: `<svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"/></svg>`,
    title: 'Arsitektur Multisite',
    description:
      'Kelola banyak sekolah dalam satu dashboard terpusat. Cukup hubungkan domain sekolah ke IP server pusat kami dan mulai.',
    dark: false,
  },
  {
    icon: `<svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>`,
    title: 'Pusat Kendali Aman',
    description:
      'Superadmin memiliki kontrol penuh dengan sistem permission berlapis. Audit log, manajemen domain, dan integrasi sekolah baru.',
    dark: true,
  },
  {
    icon: `<svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/></svg>`,
    title: 'Laporan Real-time',
    description:
      'Pantau data absensi seluruh sekolah secara live 24/7. Ekspor laporan ke PDF/Excel dengan satu klik.',
    dark: false,
  },
];

const faqs = [
  {
    q: 'Apa itu Selanga?',
    a: 'Selanga adalah platform SaaS manajemen sekolah yang memungkinkan banyak sekolah terhubung dalam satu sistem terpusat. Setiap sekolah memiliki domain dan panel administrasi sendiri untuk mengelola siswa, guru, dan absensi, sementara administrator pusat dapat memantau seluruh sistem melalui satu dasbor.',
  },
  {
    q: 'Apakah setiap sekolah memiliki panel sendiri?',
    a: 'Ya. Setiap sekolah yang menggunakan Selanga mendapatkan domain dan panel administrasi masing-masing sehingga dapat mengelola data siswa, guru, dan absensi secara mandiri.',
  },
  {
    q: 'Apakah data setiap sekolah terpisah?',
    a: 'Ya. Meskipun berada dalam satu server pusat, setiap sekolah memiliki database dan akses yang terpisah untuk menjaga keamanan dan privasi data.',
  },
  {
    q: 'Apakah Selanga bisa digunakan banyak sekolah sekaligus?',
    a: 'Tentu. Selanga dirancang dengan arsitektur multisite sehingga dapat melayani banyak sekolah sekaligus dalam satu sistem yang terintegrasi.',
  },
];

const stats = [
  { value: '500+', label: 'Sekolah Terhubung' },
  { value: '150rb+', label: 'Siswa Terdata' },
  { value: '99.9%', label: 'Uptime Server' },
  { value: '<0.5s', label: 'Response Time' },
];

const schoolLogos = [
  {
    name: 'SMKN 1 Karang Baru',
    logo: '/logos/logo-smkn1-karangbaru.png',
    url: 'http://google.com',
  },
  { name: 'SMAN 1 Langsa', logo: '/logos/logo-sman1-langsa.png', url: 'http://google.com' },
  { name: 'SMKN 3 Langsa', logo: '/logos/logo-smkn3-langsa.png', url: 'http://google.com' },
  { name: 'SMA Budi Luhur', logo: '/logos/logo-sma-budiluhur.png', url: 'http://google.com' },
  { name: 'SMAN Modal Bangsa', logo: '/logos/logo-sman-modalbangsa.png', url: 'http://google.com' },
];
</script>

<template>
  <div class="bg-white text-gray-800 font-body transition-all duration-500 overflow-x-hidden">
    <!-- LOADING SCREEN -->
    <LoadingScreen appName="Selanga" subLabel="Administrator Panel" />
    <!-- NAVBAR -->
    <nav
      id="navbar"
      class="fixed top-0 w-full z-50 transition-all duration-300 py-4 px-6 lg:px-16"
      :class="{ 'nav-scrolled !py-3': isScrolled }"
    >
      <div class="max-w-7xl mx-auto flex items-center justify-between">
        <router-link to="/" class="flex items-center gap-3 group">
          <div class="w-10 h-10 rounded-xl flex items-center justify-center transition-all">
            <img
              :src="isScrolled ? '/logo-blue.png' : '/logo.png'"
              alt="Logo Selanga"
              class="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
            />
          </div>
          <div>
            <span
              class="font-display font-black text-xl tracking-tight transition-colors block leading-none"
              :class="isScrolled ? 'text-[#0f2155]' : 'text-white'"
            >
              Selanga
            </span>
            <span
              class="text-[9px] font-black uppercase tracking-[0.2em] transition-colors"
              :class="isScrolled ? 'text-[#0f2155]' : 'text-white'"
            >
              Main Area
            </span>
          </div>
        </router-link>

        <div class="hidden lg:flex items-center gap-8">
          <a
            href="#beranda"
            class="nav-link text-sm font-bold transition-colors"
            :class="
              isScrolled ? 'text-gray-500 hover:text-[#0f2155]' : 'text-white/80 hover:text-white'
            "
            >Beranda</a
          >
          <a
            href="#fitur"
            class="nav-link text-sm font-bold transition-colors"
            :class="
              isScrolled ? 'text-gray-500 hover:text-[#0f2155]' : 'text-white/80 hover:text-white'
            "
            >Fitur</a
          >
          <a
            href="#hubungi"
            class="nav-link text-sm font-bold transition-colors"
            :class="
              isScrolled ? 'text-gray-500 hover:text-[#0f2155]' : 'text-white/80 hover:text-white'
            "
            >Hubungi Kami</a
          >
          <a
            href="#tentang"
            class="nav-link text-sm font-bold transition-colors"
            :class="
              isScrolled ? 'text-gray-500 hover:text-[#0f2155]' : 'text-white/80 hover:text-white'
            "
            >Tentang</a
          >
          <a
            href="#faq"
            class="nav-link text-sm font-bold transition-colors"
            :class="
              isScrolled ? 'text-gray-500 hover:text-[#0f2155]' : 'text-white/80 hover:text-white'
            "
            >FAQ</a
          >
        </div>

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

      <div
        v-if="isMobileMenuOpen"
        class="lg:hidden mt-4 bg-white rounded-2xl shadow-2xl p-6 mx-0 border border-gray-100"
      >
        <a
          href="#beranda"
          class="block py-3 text-[#0f2155] font-bold text-sm border-b border-gray-100"
          @click="toggleMenu"
          >Beranda</a
        >
        <a
          href="#fitur"
          class="block py-3 text-[#0f2155] font-bold text-sm border-b border-gray-100"
          @click="toggleMenu"
          >Fitur</a
        >
        <a
          href="#hubungi"
          class="block py-3 text-[#0f2155] font-bold text-sm border-b border-gray-100"
          @click="toggleMenu"
          >Hubungi Kami</a
        >
        <a
          href="#tentang"
          class="block py-3 text-[#0f2155] font-bold text-sm border-b border-gray-100"
          @click="toggleMenu"
          >Tentang</a
        >
        <a href="#faq" class="block py-3 text-[#0f2155] font-bold text-sm" @click="toggleMenu"
          >FAQ</a
        >
        <router-link
          to="/login"
          class="mt-5 block bg-blue-600 text-white text-center font-black text-sm px-5 py-4 rounded-xl hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200"
          @click="toggleMenu"
        >
          Masuk Portal →
        </router-link>
      </div>
    </nav>

    <!-- HERO -->
    <section
      id="beranda"
      class="hero-bg min-h-screen flex items-center relative overflow-hidden pt-20"
    >
      <!-- Background decorations -->
      <div class="absolute inset-0 dot-pattern opacity-10"></div>
      <div
        class="absolute -top-40 -right-40 w-[700px] h-[700px] bg-blue-400/20 rounded-full blur-[120px] pointer-events-none"
      ></div>
      <div
        class="absolute bottom-0 -left-40 w-[500px] h-[500px] bg-blue-900/40 rounded-full blur-[100px] pointer-events-none"
      ></div>
      <div
        class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[900px] bg-blue-700/10 rounded-full blur-[150px] pointer-events-none"
      ></div>

      <div class="max-w-7xl mx-auto px-6 lg:px-16 w-full py-24 relative z-10">
        <div class="grid lg:grid-cols-2 gap-20 items-center">
          <!-- Text Side -->
          <div>
            <div
              class="inline-flex items-center gap-2.5 bg-white/10 backdrop-blur-md border border-white/25 text-white text-xs font-black px-5 py-2.5 rounded-full mb-8 fade-up shadow-sm"
            >
              <span
                class="w-2.5 h-2.5 bg-green-400 rounded-full animate-pulse shadow-[0_0_8px_rgba(74,222,128,0.6)]"
              ></span>
              Tersedia untuk Seluruh Sekolah di Indonesia
            </div>
            <h1
              class="font-display text-5xl lg:text-7xl text-white leading-[1.1] mb-8 fade-up-2 font-black"
            >
              Modernkan<br />
              <span class="text-transparent bg-clip-text bg-gradient-to-r from-blue-200 to-cyan-200"
                >Platform Manajemen Sekolahmu </span
              ><br />
              Dalam Satu Server.
            </h1>
            <p
              class="text-blue-100/90 text-lg lg:text-xl leading-relaxed mb-10 max-w-lg fade-up-3 font-medium"
            >
              <strong class="text-white">Selanga</strong> adalah Platform SaaS manajemen sekolah
              berbasis multisite yang membantu sekolah mengelola siswa, guru, dan absensi secara
              digital, terpusat, dan efisien.
              <strong class="text-white">Satu pusat data, ribuan sekolah terhubung.</strong>
            </p>
            <div class="flex flex-wrap gap-4 fade-up-4">
              <router-link
                to="/login"
                class="bg-white text-blue-700 font-black px-8 py-4 rounded-2xl hover:bg-blue-50 transition-all shadow-2xl shadow-black/20 hover:-translate-y-1 flex items-center gap-3 group"
              >
                Masuk ke Panel
                <svg
                  class="w-5 h-5 group-hover:translate-x-1 transition-transform"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2.5"
                    d="M13 7l5 5m0 0l-5 5m5-5H6"
                  />
                </svg>
              </router-link>
              <a
                href="#fitur"
                class="border-2 border-white/30 text-white font-bold px-8 py-4 rounded-2xl hover:border-white hover:bg-white/10 transition-all backdrop-blur-sm flex items-center gap-2"
              >
                Pelajari Fitur
              </a>
            </div>

            <!-- Stats Row -->
            <div
              ref="statsRow"
              class="grid grid-cols-4 gap-6 mt-14 pt-10 border-t border-white/15 fade-up-4"
            >
              <div v-for="s in stats" :key="s.label">
                <div class="font-display text-2xl text-white font-black" :data-counter="s.value">
                  0
                </div>
                <div class="text-blue-300/80 text-xs mt-1 font-bold leading-tight">
                  {{ s.label }}
                </div>
              </div>
            </div>
          </div>

          <!-- Dashboard Preview -->
          <div class="relative fade-up-4">
            <!-- Glow -->
            <div class="absolute -inset-4 bg-blue-500/20 rounded-[3rem] blur-2xl"></div>
            <div
              class="relative rounded-[2rem] overflow-hidden shadow-[0_40px_80px_-16px_rgba(0,0,0,0.4)] border border-white/15 group"
            >
              <img
                :src="superadminDashboard"
                alt="Dashboard selanga"
                class="w-full h-[540px] object-cover object-top group-hover:scale-105 transition-transform duration-1000"
              />
              <div
                class="absolute inset-0 bg-gradient-to-t from-[#0f2155]/70 via-[#0f2155]/20 to-transparent"
              ></div>

              <!-- Floating badge - top -->
              <div
                class="absolute top-6 right-6 glass-card p-4 rounded-2xl shadow-2xl animate-bounce-slow"
              >
                <div class="flex items-center gap-3">
                  <div
                    class="w-9 h-9 bg-green-500 rounded-full flex items-center justify-center text-white font-black text-sm shadow-lg shadow-green-500/30"
                  >
                    ✓
                  </div>
                  <div>
                    <div class="text-[9px] text-white/60 uppercase tracking-widest font-black">
                      Update Terakhir
                    </div>
                    <div class="text-white font-black text-xs">SMKN 1 Karang Baru</div>
                  </div>
                </div>
              </div>

              <!-- Floating badge - bottom -->
              <div class="absolute bottom-6 left-6 glass-card px-6 py-5 rounded-3xl shadow-2xl">
                <div class="text-white font-display font-black text-4xl mb-0.5">98.5%</div>
                <div class="text-blue-200/80 text-xs font-bold leading-tight">
                  Rata-rata Kehadiran Global
                </div>
                <div class="mt-2 flex gap-1">
                  <div
                    v-for="i in 5"
                    :key="i"
                    class="h-1 rounded-full"
                    :class="i <= 4 ? 'bg-green-400 flex-[2]' : 'bg-white/20 flex-[1]'"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Wave bottom -->
      <div class="absolute bottom-0 left-0 right-0">
        <svg viewBox="0 0 1440 80" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M0 80L1440 80L1440 40C1200 80 960 0 720 20C480 40 240 80 0 40L0 80Z"
            fill="white"
          />
        </svg>
      </div>
    </section>

    <!-- LOGO STRIP / TRUSTED BY -->
    <section class="py-16 px-6 lg:px-16 bg-white border-b border-gray-100" data-reveal>
      <div class="max-w-7xl mx-auto text-center">
        <p class="text-gray-400 text-xs font-black uppercase tracking-[0.3em] mb-12">
          Dipercaya oleh banyak lembaga pendidikan
        </p>
        <div class="flex flex-wrap justify-center items-center gap-10 lg:gap-16">
          <div class="school-marquee overflow-hidden w-full">
            <div class="school-marquee-inner flex gap-6">
              <div class="relative w-full overflow-hidden">
                <!-- Marquee Text -->
                <marquee-text :duration="60" :loop="true" :pause-on-hover="true" class="w-full">
                  <div class="flex gap-4">
                    <a
                      v-for="school in schoolLogos"
                      :key="school.name"
                      class="school-logo-item flex flex-row items-center gap-3 mr-8"
                      :href="school.url"
                      target="_blank"
                    >
                      <img
                        :src="school.logo"
                        :alt="school.name"
                        class="h-7 w-auto object-contain transition-all duration-500 school-logo group-hover:filter-none"
                      />
                      <span
                        class="text-xl font-display font-normal text-gray-300 tracking-widest group-hover:text-gray-700 transition-colors"
                      >
                        {{ school.name }}
                      </span>
                    </a>
                  </div>
                </marquee-text>

                <!-- Fade overlay kiri -->
                <div
                  class="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-white/100 to-white/0"
                ></div>
                <!-- Fade overlay kanan -->
                <div
                  class="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-white/100 to-white/0"
                ></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- FITUR / KEUNGGULAN -->
    <section id="fitur" class="py-28 px-6 lg:px-16 bg-blue-50/40" data-reveal>
      <div class="max-w-7xl mx-auto">
        <div class="text-center mb-20">
          <div
            class="inline-block bg-blue-100 text-blue-700 text-xs font-black px-5 py-2 rounded-full mb-5 uppercase tracking-widest"
          >
            Keunggulan Kami
          </div>
          <h2
            class="font-display text-4xl lg:text-6xl text-[#0f2155] mb-6 font-black leading-tight"
          >
            Satu Platform,<br /><span class="text-blue-600">Ribuan Sekolah</span>
          </h2>
          <p class="text-gray-500 text-lg max-w-2xl mx-auto font-medium">
            Dirancang untuk skalabilitas masif dengan kontrol sentralisasi penuh bagi administrator
            masing-masing sekolah.
          </p>
        </div>

        <div class="grid md:grid-cols-3 gap-8">
          <div
            v-for="feat in features"
            :key="feat.title"
            class="p-10 rounded-[2.5rem] card-hover relative overflow-hidden group"
            :class="
              feat.dark
                ? 'bg-[#0f2155] shadow-2xl shadow-blue-900/30'
                : 'bg-white border border-gray-100 shadow-sm'
            "
          >
            <div
              class="absolute top-0 right-0 w-36 h-36 rounded-bl-full -mr-10 -mt-10 transition-all group-hover:scale-125"
              :class="feat.dark ? 'bg-white/5' : 'bg-blue-50'"
            ></div>
            <div
              class="w-16 h-16 rounded-2xl flex items-center justify-center text-white mb-8 shadow-lg relative"
              :class="feat.dark ? 'bg-blue-500 shadow-blue-500/20' : 'bg-blue-600 shadow-blue-200'"
              v-html="feat.icon"
            ></div>
            <h3
              class="text-2xl font-black mb-4"
              :class="feat.dark ? 'text-white' : 'text-[#0f2155]'"
            >
              {{ feat.title }}
            </h3>
            <p
              class="font-medium leading-relaxed"
              :class="feat.dark ? 'text-blue-100/70' : 'text-gray-500'"
            >
              {{ feat.description }}
            </p>
          </div>
        </div>

        <!-- Extra feature grid -->
        <div class="grid md:grid-cols-2 gap-8 mt-8">
          <div
            class="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm p-10 card-hover flex items-start gap-6 group"
          >
            <div
              class="w-14 h-14 bg-blue-50 group-hover:bg-blue-600 rounded-2xl flex items-center justify-center text-blue-600 group-hover:text-white transition-all flex-shrink-0"
            >
              <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
            </div>
            <div>
              <h4 class="font-black text-[#0f2155] text-xl mb-3">Manajemen Role Berlapis</h4>
              <p class="text-gray-500 font-medium leading-relaxed">
                Superadmin, Admin Wilayah, Admin Sekolah, Guru, dan Siswa — masing-masing dengan hak
                akses yang presisi dan terstruktur.
              </p>
            </div>
          </div>
          <div
            class="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm p-10 card-hover flex items-start gap-6 group"
          >
            <div
              class="w-14 h-14 bg-blue-50 group-hover:bg-blue-600 rounded-2xl flex items-center justify-center text-blue-600 group-hover:text-white transition-all flex-shrink-0"
            >
              <svg class="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z"
                />
              </svg>
            </div>
            <div>
              <h4 class="font-black text-[#0f2155] text-xl mb-3">Akses via Mobile</h4>
              <p class="text-gray-500 font-medium leading-relaxed">
                Panel yang fully responsive. Guru bisa mencatat absensi kelas langsung dari
                smartphone tanpa perlu install aplikasi tambahan.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- HIERARKI AKSES -->
    <section class="py-28 px-6 lg:px-16 bg-white overflow-hidden" data-reveal>
      <div class="max-w-7xl mx-auto grid lg:grid-cols-2 gap-24 items-center">
        <!-- Cards Visual -->
        <div class="relative">
          <div class="grid grid-cols-2 gap-6">
            <div
              class="aspect-square bg-[#0f2155] rounded-[2.5rem] p-8 mt-12 flex flex-col justify-between card-hover shadow-2xl shadow-blue-900/30"
            >
              <div
                class="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center text-white font-black text-sm border border-white/20"
              >
                AS
              </div>
              <div>
                <div class="text-[10px] text-blue-300/60 font-black uppercase tracking-widest mb-1">
                  Level 1
                </div>
                <h4 class="font-black text-white text-xl">Admin Sekolah</h4>
                <p class="text-blue-300/60 text-xs font-bold mt-1">
                  Panel Administrator Masing-masing Sekolah
                </p>
              </div>
            </div>
            <div
              class="aspect-square bg-white rounded-[2.5rem] p-8 flex flex-col justify-between card-hover border border-gray-100 shadow-sm -mt-6"
            >
              <div
                class="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 font-black text-sm"
              >
                GS
              </div>
              <div>
                <div class="text-[10px] text-blue-400 font-black uppercase tracking-widest mb-1">
                  Level 2
                </div>
                <h4 class="font-black text-[#0f2155] text-xl">Guru/Staff</h4>
                <p class="text-gray-400 text-xs font-bold mt-1">
                  Catat Absensi Guru/Staf dan Siswa
                </p>
              </div>
            </div>
          </div>
          <div
            class="absolute -z-10 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[130%] h-[130%] bg-blue-50/50 rounded-full blur-3xl"
          ></div>
        </div>

        <!-- Text -->
        <div>
          <div
            class="inline-block bg-blue-100 text-blue-700 text-xs font-black px-5 py-2 rounded-full mb-6 uppercase tracking-widest"
          >
            Hierarki Akses
          </div>
          <h2
            class="font-display text-4xl lg:text-5xl text-[#0f2155] mb-8 font-black leading-tight"
          >
            Kontrol yang Terstruktur & <span class="text-blue-600">Aman</span>
          </h2>
          <p class="text-gray-500 text-lg leading-relaxed mb-10 font-medium">
            Dari Administrator sekolah hingga guru di kelas — setiap pengguna memiliki ruang akses
            yang presisi berdasarkan level perannya. Tidak ada yang bisa melampaui batasnya.
          </p>
          <div class="space-y-6">
            <div class="flex gap-5 items-start">
              <div
                class="w-10 h-10 rounded-xl bg-blue-100 flex-shrink-0 flex items-center justify-center text-blue-700 font-black"
              >
                1
              </div>
              <div>
                <h5 class="text-lg font-black text-[#0f2155] mb-1">Panel Admin Sekolah</h5>
                <p class="text-gray-500 font-medium leading-relaxed text-sm">
                  Admin Sekolah, Guru, dan Siswa beroperasi mandiri di panel sekolah masing-masing.
                </p>
              </div>
            </div>
            <div class="flex gap-5 items-start">
              <div
                class="w-10 h-10 rounded-xl bg-blue-100 flex-shrink-0 flex items-center justify-center text-blue-700 font-black"
              >
                2
              </div>
              <div>
                <h5 class="text-lg font-black text-[#0f2155] mb-1">Panel Guru/Staff</h5>
                <p class="text-gray-500 font-medium leading-relaxed text-sm">
                  Guru dapat mencatat kehadiran diri sendiri serta melakukan absensi siswa langsung
                  dari kelas.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- HUBUNGI KAMI -->
    <section
      id="hubungi"
      class="py-28 px-6 lg:px-16 bg-[#0f2155] relative overflow-hidden"
      data-reveal
    >
      <div
        class="absolute -top-40 -right-40 w-[600px] h-[600px] bg-blue-600/20 rounded-full blur-[100px]"
      ></div>
      <div class="absolute bottom-0 left-0 w-80 h-80 bg-blue-900/50 rounded-full blur-[80px]"></div>

      <div class="max-w-7xl mx-auto relative z-10">
        <div class="grid lg:grid-cols-2 gap-20 items-center">
          <!-- Left Content -->
          <div>
            <div
              class="inline-block bg-blue-500/20 border border-blue-400/20 text-blue-200 text-xs font-black px-5 py-2 rounded-full mb-6 uppercase tracking-widest"
            >
              Hubungi Kami
            </div>
            <h2 class="font-display text-4xl lg:text-5xl text-white mb-6 font-black leading-tight">
              Tertarik Menggunakan <span class="text-blue-300">Selanga?</span>
            </h2>
            <p class="text-blue-100/70 text-lg leading-relaxed mb-6 font-medium">
              Kami memahami bahwa setiap sekolah memiliki kebutuhan unik. Tim kami siap berdiskusi
              dengan Anda untuk menemukan solusi terbaik — mulai dari fitur yang dibutuhkan,
              kapasitas pengguna, hingga dukungan teknis yang sesuai.
            </p>
            <p class="text-blue-100/50 leading-relaxed mb-10 font-medium">
              Tidak perlu khawatir soal biaya di awal. Hubungi kami dulu, ceritakan kebutuhan Anda,
              dan kami akan menyusun penawaran yang paling tepat untuk institusi Anda.
            </p>

            <!-- Keunggulan singkat -->
            <div class="space-y-5 mb-12">
              <div class="flex items-start gap-4">
                <div
                  class="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center flex-shrink-0"
                >
                  <svg
                    class="w-5 h-5 text-blue-300"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2.5"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                <div>
                  <h4 class="font-black text-white text-sm">Konsultasi Gratis</h4>
                  <p class="text-blue-200/50 text-sm font-medium">
                    Tim kami dengan senang hati membantu Anda memahami platform Selanga tanpa biaya.
                  </p>
                </div>
              </div>
              <div class="flex items-start gap-4">
                <div
                  class="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center flex-shrink-0"
                >
                  <svg
                    class="w-5 h-5 text-blue-300"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2.5"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                <div>
                  <h4 class="font-black text-white text-sm">Penawaran Fleksibel</h4>
                  <p class="text-blue-200/50 text-sm font-medium">
                    Paket disesuaikan dengan jumlah siswa, dan fitur yang Anda butuhkan.
                  </p>
                </div>
              </div>
              <div class="flex items-start gap-4">
                <div
                  class="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center flex-shrink-0"
                >
                  <svg
                    class="w-5 h-5 text-blue-300"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2.5"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                <div>
                  <h4 class="font-black text-white text-sm">Pendampingan Setup</h4>
                  <p class="text-blue-200/50 text-sm font-medium">
                    Kami bantu proses onboarding, migrasi data, hingga pelatihan penggunaan sistem.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <!-- Right: Contact Card -->
          <div
            class="bg-white rounded-[3rem] p-10 lg:p-12 shadow-[0_40px_80px_-16px_rgba(0,0,0,0.4)]"
          >
            <h3 class="font-display text-2xl font-black text-[#0f2155] mb-3">Hubungi Tim Kami</h3>
            <p class="text-gray-400 text-sm font-medium mb-10">
              Isi formulir di bawah atau hubungi kami langsung melalui kanal yang tersedia.
            </p>

            <form class="space-y-5">
              <div>
                <label class="block text-sm font-bold text-gray-700 mb-1.5 ml-1"
                  >Nama Lengkap</label
                >
                <input
                  type="text"
                  placeholder="Masukkan nama Anda"
                  class="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl px-5 py-4 text-sm focus:outline-none focus:border-blue-600 focus:bg-white transition-all font-medium"
                />
              </div>
              <div>
                <label class="block text-sm font-bold text-gray-700 mb-1.5 ml-1"
                  >Nama Sekolah / Instansi</label
                >
                <input
                  type="text"
                  placeholder="Contoh: SMKN 1 Karang Baru"
                  class="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl px-5 py-4 text-sm focus:outline-none focus:border-blue-600 focus:bg-white transition-all font-medium"
                />
              </div>
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-bold text-gray-700 mb-1.5 ml-1">Email</label>
                  <input
                    type="email"
                    placeholder="email@instansi.id"
                    class="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl px-5 py-4 text-sm focus:outline-none focus:border-blue-600 focus:bg-white transition-all font-medium"
                  />
                </div>
                <div>
                  <label class="block text-sm font-bold text-gray-700 mb-1.5 ml-1"
                    >No. WhatsApp</label
                  >
                  <input
                    type="tel"
                    placeholder="08xxxxxxxxxx"
                    class="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl px-5 py-4 text-sm focus:outline-none focus:border-blue-600 focus:bg-white transition-all font-medium"
                  />
                </div>
              </div>
              <div>
                <label class="block text-sm font-bold text-gray-700 mb-1.5 ml-1"
                  >Pesan (Opsional)</label
                >
                <textarea
                  rows="3"
                  placeholder="Ceritakan kebutuhan sekolah Anda..."
                  class="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl px-5 py-4 text-sm focus:outline-none focus:border-blue-600 focus:bg-white transition-all font-medium resize-none"
                ></textarea>
              </div>
              <button
                type="submit"
                class="w-full bg-gradient-to-r from-blue-700 to-blue-600 text-white font-black py-5 rounded-2xl shadow-xl shadow-blue-300/30 hover:-translate-y-1 hover:shadow-2xl transition-all text-base"
              >
                Kirim Pesan Sekarang →
              </button>
            </form>

            <div class="mt-8 pt-8 border-t border-gray-100 grid grid-cols-2 gap-6">
              <div class="flex items-center gap-3">
                <div
                  class="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center flex-shrink-0"
                >
                  <svg
                    class="w-5 h-5 text-blue-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                </div>
                <div>
                  <div class="text-[10px] text-gray-400 font-black uppercase tracking-wider">
                    Email
                  </div>
                  <div class="text-sm font-bold text-[#0f2155]">info@selanga.id</div>
                </div>
              </div>
              <div class="flex items-center gap-3">
                <div
                  class="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center flex-shrink-0"
                >
                  <svg
                    class="w-5 h-5 text-blue-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                    />
                  </svg>
                </div>
                <div>
                  <div class="text-[10px] text-gray-400 font-black uppercase tracking-wider">
                    WhatsApp
                  </div>
                  <div class="text-sm font-bold text-[#0f2155]">0852-xxxx-xxxx</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- TENTANG -->
    <section id="tentang" class="py-28 px-6 lg:px-16 bg-white overflow-hidden" data-reveal>
      <div class="max-w-7xl mx-auto">
        <div class="grid lg:grid-cols-2 gap-24 items-center">
          <div>
            <div
              class="inline-block bg-blue-100 text-blue-700 text-xs font-black px-5 py-2 rounded-full mb-6 uppercase tracking-widest"
            >
              Tentang selanga
            </div>
            <h2
              class="font-display text-4xl lg:text-5xl text-[#0f2155] mb-8 font-black leading-tight"
            >
              Mengapa Memilih <span class="text-blue-600">selanga?</span>
            </h2>
            <p class="text-gray-500 text-lg leading-relaxed mb-6 font-medium">
              selanga lahir dari kebutuhan nyata — sistem absensi yang mudah, andal, dan bisa
              melayani banyak sekolah sekaligus. Dibangun oleh tim engineer pendidikan Indonesia
              untuk Indonesia.
            </p>
            <p class="text-gray-500 leading-relaxed mb-10 font-medium">
              Kami percaya bahwa data kehadiran yang akurat adalah fondasi utama manajemen
              pendidikan yang baik. Dengan selanga, tidak ada lagi absensi manual yang rentan
              manipulasi.
            </p>
            <div class="grid grid-cols-2 gap-6">
              <div class="bg-blue-50 rounded-3xl p-7 border border-blue-100">
                <div class="text-4xl font-display font-black text-[#0f2155] mb-1">2+</div>
                <div class="text-gray-500 text-sm font-bold">Tahun Pengembangan</div>
              </div>
              <div class="bg-blue-600 rounded-3xl p-7">
                <div class="text-4xl font-display font-black text-white mb-1">100%</div>
                <div class="text-blue-200/70 text-sm font-bold">Buatan Indonesia</div>
              </div>
            </div>
          </div>

          <div class="relative">
            <div class="bg-blue-50 rounded-[3rem] p-10 border border-blue-100">
              <h3 class="font-display text-2xl font-black text-[#0f2155] mb-8">
                Teknologi yang Digunakan
              </h3>
              <div class="space-y-6">
                <div
                  v-for="tech in [
                    { name: 'Backend: Express & Node.js', pct: 100 },
                    { name: 'Frontend: Vue 3 + TypeScript', pct: 100 },
                    { name: 'Styling: Tailwind CSS', pct: 100 },
                    { name: 'Database: PostgreSQL', pct: 100 },
                    { name: 'Mobile: Flutter + Firebase', pct: 100 },
                  ]"
                  :key="tech.name"
                >
                  <div class="flex justify-between items-center mb-2">
                    <span class="text-sm font-black text-[#0f2155]">{{ tech.name }}</span>
                    <span class="text-xs font-black text-blue-600">Production Ready</span>
                  </div>
                  <div class="h-2 bg-blue-100 rounded-full overflow-hidden">
                    <div
                      class="h-full bg-gradient-to-r from-blue-600 to-blue-400 rounded-full w-full animate-pulse-bar"
                    ></div>
                  </div>
                </div>
              </div>
            </div>
            <div
              class="absolute -z-10 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-blue-50 rounded-full blur-[80px]"
            ></div>
          </div>
        </div>
      </div>
    </section>

    <!-- FAQ -->
    <section id="faq" class="py-28 px-6 lg:px-16 bg-gray-50" data-reveal>
      <div class="max-w-4xl mx-auto">
        <div class="text-center mb-16">
          <div
            class="inline-block bg-blue-100 text-blue-700 text-xs font-black px-5 py-2 rounded-full mb-5 uppercase tracking-widest"
          >
            FAQ
          </div>
          <h2 class="font-display text-4xl lg:text-5xl text-[#0f2155] font-black">
            Ada Pertanyaan?
          </h2>
        </div>

        <div class="space-y-4">
          <div
            v-for="(faq, i) in faqs"
            :key="i"
            class="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden transition-all duration-300"
          >
            <button
              class="w-full flex items-center justify-between gap-6 p-8 text-left group"
              @click="toggleFaq(i)"
            >
              <span
                class="font-black text-lg text-[#0f2155] group-hover:text-blue-600 transition-colors"
                >{{ faq.q }}</span
              >
              <div class="group cursor-pointer">
                <div
                  class="w-8 h-8 rounded-xl bg-blue-50 group-hover:bg-blue-600 flex items-center justify-center flex-shrink-0 transition-all"
                  :class="activeFaq === i ? 'bg-blue-600 rotate-45' : ''"
                >
                  <svg
                    class="w-5 h-5 transition-colors"
                    :class="activeFaq === i ? 'text-white' : 'text-blue-600 group-hover:text-white'"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2.5"
                      d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                    />
                  </svg>
                </div>
              </div>
            </button>
            <div v-if="activeFaq === i" class="px-8 pb-8">
              <p class="text-gray-500 font-medium leading-relaxed">{{ faq.a }}</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- CTA SECTION -->
    <section class="py-28 px-6 lg:px-16 bg-white overflow-hidden" data-reveal>
      <div class="max-w-5xl mx-auto">
        <div
          class="hero-bg rounded-[3rem] p-16 text-center relative overflow-hidden shadow-2xl shadow-blue-200"
        >
          <div class="absolute inset-0 dot-pattern opacity-10"></div>
          <div
            class="absolute -top-20 -right-20 w-80 h-80 bg-blue-400/20 rounded-full blur-3xl"
          ></div>
          <div
            class="absolute -bottom-20 -left-20 w-80 h-80 bg-blue-900/40 rounded-full blur-3xl"
          ></div>
          <div class="relative z-10">
            <div
              class="inline-block bg-white/10 border border-white/25 text-white text-xs font-black px-5 py-2 rounded-full mb-8 uppercase tracking-widest"
            >
              Siap Memulai?
            </div>
            <h2 class="font-display text-4xl lg:text-6xl text-white font-black mb-6 leading-tight">
              Bergabunglah dengan<br /><span class="text-blue-200">500+ Sekolah</span>
            </h2>
            <p class="text-blue-100/80 text-xl mb-10 max-w-2xl mx-auto font-medium">
              Transformasi digital manajemen kehadiran sekolah Anda dimulai dari satu langkah.
            </p>
            <div class="flex flex-wrap gap-4 justify-center">
              <router-link
                to="/login"
                class="bg-white text-blue-700 font-black px-10 py-5 rounded-2xl hover:bg-blue-50 transition-all shadow-2xl hover:-translate-y-1 text-lg"
              >
                Mulai Gratis Sekarang →
              </router-link>
              <a
                href="#fitur"
                class="border-2 border-white/40 text-white font-bold px-10 py-5 rounded-2xl hover:bg-white/10 transition-all text-lg"
              >
                Pelajari Lebih Lanjut
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- FOOTER -->
    <footer class="bg-[#0f2155] text-white py-20 px-6 lg:px-16 border-t border-white/5">
      <div class="absolute inset-0 dot-pattern opacity-10 pointer-events-none"></div>
      <div
        class="absolute -top-40 w-[700px] h-[700px] bg-blue-400/20 rounded-full blur-[120px] pointer-events-none"
      ></div>
      <div
        class="absolute bottom-0 -left-40 w-[500px] h-[500px] bg-blue-900/40 rounded-full blur-[100px] pointer-events-none"
      ></div>
      <div
        class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[900px] bg-blue-700/10 rounded-full blur-[150px] pointer-events-none"
      ></div>

      <div class="max-w-7xl mx-auto">
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-12 mb-16">
          <div class="col-span-2 lg:col-span-1">
            <div class="flex items-center gap-3 mb-6">
              <div class="w-10 h-10 rounded-xl flex items-center justify-center">
                <img
                  src="/logo.png"
                  alt="Logo Selanga"
                  class="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div>
                <span class="font-display font-black text-xl tracking-tight block leading-none"
                  >Selanga</span
                >
                <span class="text-[9px] text-blue-400 font-black uppercase tracking-[0.2em]"
                  >Administrator</span
                >
              </div>
            </div>
            <p class="text-blue-200/50 max-w-sm mb-8 font-medium leading-relaxed text-sm">
              Sistem manajemen kehadiran sekolah berbasis multisite terbaik untuk efisiensi
              pendidikan di era digital.
            </p>
            <div class="flex gap-3">
              <a
                href="#"
                class="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center hover:bg-blue-600 transition-all font-black text-xs border border-white/5"
                >FB</a
              >
              <a
                href="#"
                class="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center hover:bg-blue-600 transition-all font-black text-xs border border-white/5"
                >IG</a
              >
              <a
                href="#"
                class="w-10 h-10 bg-white/5 rounded-xl flex items-center justify-center hover:bg-blue-600 transition-all font-black text-xs border border-white/5"
                >X</a
              >
            </div>
          </div>
          <div>
            <h4 class="font-black text-sm uppercase tracking-widest mb-8 text-blue-200/40">
              Navigasi
            </h4>
            <ul class="space-y-4 text-blue-100 font-bold text-sm">
              <li>
                <a
                  href="#beranda"
                  class="hover:text-white transition-all inline-block hover:translate-x-1"
                  >Beranda</a
                >
              </li>
              <li>
                <a
                  href="#fitur"
                  class="hover:text-white transition-all inline-block hover:translate-x-1"
                  >Fitur Unggulan</a
                >
              </li>
              <li>
                <a
                  href="#hubungi"
                  class="hover:text-white transition-all inline-block hover:translate-x-1"
                  >Hubungi Kami</a
                >
              </li>
              <li>
                <a
                  href="#tentang"
                  class="hover:text-white transition-all inline-block hover:translate-x-1"
                  >Tentang Kami</a
                >
              </li>
              <li>
                <a
                  href="#faq"
                  class="hover:text-white transition-all inline-block hover:translate-x-1"
                  >FAQ</a
                >
              </li>
            </ul>
          </div>
          <div>
            <!-- space-y-4 text-blue-100 font-bold text-sm -->
            <h4 class="font-black text-sm uppercase tracking-widest mb-8 text-blue-200/40">
              Produk
            </h4>
            <ul class="space-y-4 text-blue-100 font-bold text-sm">
              <li>
                <a href="#" class="hover:text-white transition-all inline-block hover:translate-x-1"
                  >Panel Admin Sekolah</a
                >
              </li>
              <li>
                <a href="#" class="hover:text-white transition-all inline-block hover:translate-x-1"
                  >Panel Guru/Staff</a
                >
              </li>
            </ul>
          </div>
          <div>
            <h4 class="font-black text-sm uppercase tracking-widest mb-8 text-blue-200/40">
              Dukungan
            </h4>
            <ul class="space-y-4 text-blue-100 font-bold text-sm">
              <li>
                <a href="#" class="hover:text-white transition-all inline-block hover:translate-x-1"
                  >Dokumentasi API</a
                >
              </li>
              <li>
                <a href="#" class="hover:text-white transition-all inline-block hover:translate-x-1"
                  >Pusat Bantuan</a
                >
              </li>
              <li>
                <a href="#" class="hover:text-white transition-all inline-block hover:translate-x-1"
                  >Syarat & Ketentuan</a
                >
              </li>
              <li>
                <a href="#" class="hover:text-white transition-all inline-block hover:translate-x-1"
                  >Kebijakan Privasi</a
                >
              </li>
            </ul>
          </div>
        </div>

        <div
          class="pt-10 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6 text-[11px] font-black text-blue-200/20 uppercase tracking-[0.2em]"
        >
          <p>© 2026 Selanga App. All Rights Reserved.</p>
          <p>Made with ❤ for Education in Indonesia</p>
          <p>Developed by DeepEasy</p>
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
  background: linear-gradient(135deg, #0f2155 0%, #1d4ed8 55%, #2563eb 100%);
}

.nav-scrolled {
  background: rgba(255, 255, 255, 0.96) !important;
  backdrop-filter: blur(20px);
  box-shadow: 0 4px 30px rgba(0, 0, 0, 0.06);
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
  animation: fadeUp 0.9s cubic-bezier(0.4, 0, 0.2, 1) forwards;
}
.fade-up-2 {
  animation: fadeUp 0.9s cubic-bezier(0.4, 0, 0.2, 1) 0.15s forwards;
  opacity: 0;
}
.fade-up-3 {
  animation: fadeUp 0.9s cubic-bezier(0.4, 0, 0.2, 1) 0.3s forwards;
  opacity: 0;
}
.fade-up-4 {
  animation: fadeUp 0.9s cubic-bezier(0.4, 0, 0.2, 1) 0.45s forwards;
  opacity: 0;
}

.dot-pattern {
  background-image: radial-gradient(circle, #bfdbfe 1.5px, transparent 1.5px);
  background-size: 28px 28px;
}

.glass-card {
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

@keyframes bounce-slow {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-14px);
  }
}
.animate-bounce-slow {
  animation: bounce-slow 4s infinite ease-in-out;
}

@keyframes pulse-bar {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.7;
  }
}
.animate-pulse-bar {
  animation: pulse-bar 2s infinite ease-in-out;
}

/* School logos: auto-convert to grayscale, colorize on hover */
.school-logo {
  filter: grayscale(100%);
  opacity: 0.5;
}
.school-logo-item:hover .school-logo {
  filter: grayscale(0%);
  opacity: 1;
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
