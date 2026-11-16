<script setup lang="ts">
import selangaLogo from '@/assets/images/brand/selanga-logo.png';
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
let statsObserver: IntersectionObserver | null = null;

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
        'Selanga adalah platform SaaS manajemen sekolah dengan panel web dan aplikasi mobile Flutter untuk membantu administrasi sekolah secara digital.',
    },
    {
      name: 'keywords',
      content:
        'Selanga, aplikasi sekolah, aplikasi mobile sekolah, Flutter, sistem informasi sekolah, manajemen sekolah, software sekolah, SaaS sekolah',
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
      content: '#082d78',
    },
    {
      property: 'og:title',
      content: 'Selanga - Aplikasi SaaS Manajemen Sekolah',
    },
    {
      property: 'og:description',
      content:
        'Platform SaaS dengan panel web dan aplikasi mobile Flutter untuk membantu sekolah bekerja secara modern, aman, dan efisien.',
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
        'Platform manajemen sekolah modern yang menghubungkan panel web dan aplikasi mobile dalam satu ekosistem.',
    },
    {
      name: 'twitter:image',
      content: 'https://selanga.com/og-image.png',
    },
  ],
});

onMounted(() => {
  sekolahStore.adminPageMeta();
  window.addEventListener('scroll', handleScroll, { passive: true });

  // Observe stats row for counter animation
  nextTick(() => {
    if (statsRow.value) {
      statsObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting && !statsAnimated) {
              statsAnimated = true;
              const counters = statsRow.value?.querySelectorAll('[data-counter]');
              counters?.forEach((el) => {
                const target = (el as HTMLElement).dataset.counter || '';
                animateCounter(el as HTMLElement, target, 2000);
              });
              statsObserver?.disconnect();
              statsObserver = null;
            }
          });
        },
        { threshold: 0.3 },
      );
      statsObserver.observe(statsRow.value);
    }
  });
});

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll);
  statsObserver?.disconnect();
  statsObserver = null;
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
  {
    q: 'Apakah Selanga memiliki aplikasi mobile?',
    a: 'Ya. Selanga memiliki aplikasi mobile berbasis Flutter untuk pegawai sekolah. Setiap build dikonfigurasi khusus untuk satu sekolah agar identitas, branding, dan sesi pengguna tetap terikat pada tenant yang benar.',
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
  <div class="landing-page font-body">
    <!-- LOADING SCREEN -->
    <LoadingScreen
      appName="Selanga"
      subLabel="Administrator Panel"
      variant="administrator"
      :minDuration="1300"
    />
    <!-- NAVBAR -->
    <nav
      id="navbar"
      class="landing-nav fixed top-0 z-50 w-full px-4 sm:px-6 lg:px-10"
      :class="{ 'is-scrolled': isScrolled }"
      aria-label="Navigasi utama"
    >
      <div class="mx-auto flex max-w-7xl items-center justify-between py-3">
        <router-link to="/" class="brand-link group flex items-center gap-3">
          <span class="brand-logo-surface">
            <img
              :src="selangaLogo"
              alt="Logo Selanga"
              class="brand-logo object-contain transition-transform duration-300 group-hover:scale-105"
            />
          </span>
          <div>
            <span
              class="brand-name font-display block text-xl font-black leading-none tracking-tight"
            >
              Selanga
            </span>
            <span
              class="brand-caption mt-1 block text-[9px] font-black uppercase tracking-[0.22em]"
            >
              Main Area
            </span>
          </div>
        </router-link>

        <div class="hidden items-center gap-7 lg:flex">
          <a href="#beranda" class="nav-link text-sm font-bold">Beranda</a>
          <a href="#fitur" class="nav-link text-sm font-bold">Fitur</a>
          <a href="#hubungi" class="nav-link text-sm font-bold">Hubungi Kami</a>
          <a href="#tentang" class="nav-link text-sm font-bold">Tentang</a>
          <a href="#faq" class="nav-link text-sm font-bold">FAQ</a>
        </div>

        <button
          type="button"
          class="mobile-menu-toggle flex h-11 w-11 items-center justify-center rounded-xl lg:hidden"
          :aria-label="isMobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'"
          :aria-expanded="isMobileMenuOpen"
          aria-controls="mobile-menu"
          @click="toggleMenu"
        >
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              v-if="!isMobileMenuOpen"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M4 6h16M4 12h16M4 18h16"
            />
            <path
              v-else
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>

      <div
        v-if="isMobileMenuOpen"
        id="mobile-menu"
        class="mobile-menu mx-auto mt-2 max-w-7xl rounded-2xl p-5 lg:hidden"
      >
        <a href="#beranda" class="mobile-nav-link" @click="toggleMenu">Beranda</a>
        <a href="#fitur" class="mobile-nav-link" @click="toggleMenu">Fitur</a>
        <a href="#hubungi" class="mobile-nav-link" @click="toggleMenu">Hubungi Kami</a>
        <a href="#tentang" class="mobile-nav-link" @click="toggleMenu">Tentang</a>
        <a href="#faq" class="mobile-nav-link" @click="toggleMenu">FAQ</a>
        <router-link
          to="/login"
          class="cta-gold mt-4 flex min-h-12 items-center justify-center rounded-xl px-5 py-3 text-center text-sm font-black"
          @click="toggleMenu"
        >
          Masuk Portal →
        </router-link>
      </div>
    </nav>

    <!-- HERO -->
    <section
      id="beranda"
      class="hero-bg relative isolate flex min-h-screen items-center overflow-hidden pt-24 sm:pt-28"
    >
      <!-- Background decorations -->
      <div class="digital-grid absolute inset-0 pointer-events-none"></div>
      <div class="hero-glow hero-glow--cyan pointer-events-none"></div>
      <div class="hero-glow hero-glow--blue pointer-events-none"></div>
      <div class="hero-petal hero-petal--one pointer-events-none"></div>
      <div class="hero-petal hero-petal--two pointer-events-none"></div>
      <div class="hero-petal hero-petal--three pointer-events-none"></div>

      <div class="relative z-10 mx-auto w-full max-w-7xl px-5 py-20 sm:px-6 sm:py-24 lg:px-10">
        <div class="grid items-center gap-14 lg:grid-cols-[1.04fr_0.96fr] lg:gap-16 xl:gap-20">
          <!-- Text Side -->
          <div class="min-w-0">
            <div
              class="hero-eyebrow fade-up mb-8 inline-flex max-w-full items-center gap-2.5 rounded-full border border-white/25 bg-white/10 px-4 py-2.5 text-xs font-black text-white backdrop-blur-md sm:px-5"
            >
              <span class="status-dot h-2.5 w-2.5 flex-shrink-0 rounded-full"></span>
              Tersedia untuk Seluruh Sekolah di Indonesia
            </div>
            <h1
              class="fade-up-2 font-display mb-7 text-4xl font-black leading-[1.08] text-white sm:text-5xl lg:text-6xl xl:text-7xl"
            >
              Modernkan<br />
              <span class="headline-accent">Platform Manajemen Sekolahmu </span><br />
              Dalam Satu Server.
            </h1>
            <p
              class="fade-up-3 mb-9 max-w-xl text-base font-medium leading-relaxed text-white/80 sm:text-lg lg:text-xl"
            >
              <strong class="text-white">Selanga</strong> adalah Platform SaaS manajemen sekolah
              berbasis multisite yang membantu sekolah mengelola siswa, guru, dan absensi secara
              digital, terpusat, dan efisien.
              <strong class="text-white">Satu pusat data, ribuan sekolah terhubung.</strong>
            </p>
            <div class="fade-up-4 flex flex-wrap gap-3 sm:gap-4">
              <router-link
                to="/login"
                class="cta-gold group flex min-h-14 items-center gap-3 rounded-2xl px-6 py-4 font-black sm:px-8"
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
                class="cta-outline flex min-h-14 items-center gap-2 rounded-2xl px-6 py-4 font-bold backdrop-blur-sm sm:px-8"
              >
                Pelajari Fitur
              </a>
            </div>

            <!-- Stats Row -->
            <div
              ref="statsRow"
              class="fade-up-4 mt-12 grid grid-cols-2 gap-x-5 gap-y-7 border-t border-white/15 pt-8 sm:mt-14 sm:grid-cols-4 sm:pt-10"
            >
              <div v-for="s in stats" :key="s.label" class="min-w-0">
                <div
                  class="font-display text-2xl font-black text-white sm:text-[1.7rem]"
                  :data-counter="s.value"
                >
                  0
                </div>
                <div class="mt-1 text-xs font-bold leading-tight text-cyan-100/75">
                  {{ s.label }}
                </div>
              </div>
            </div>
          </div>

          <!-- Dashboard Preview -->
          <div class="fade-up-4 relative min-w-0">
            <!-- Glow -->
            <div
              class="dashboard-glow pointer-events-none absolute -inset-4 rounded-[3rem] blur-2xl"
            ></div>
            <div
              class="dashboard-frame group relative overflow-hidden rounded-[1.75rem] border border-white/20 sm:rounded-[2rem]"
            >
              <img
                :src="superadminDashboard"
                alt="Dashboard selanga"
                class="h-[380px] w-full object-cover object-top transition-transform duration-1000 group-hover:scale-105 sm:h-[480px] lg:h-[540px]"
              />
              <div class="dashboard-overlay absolute inset-0"></div>

              <!-- Floating badge - top -->
              <div
                class="glass-card dashboard-badge dashboard-badge--top animate-bounce-slow absolute right-4 top-4 rounded-2xl p-3 shadow-2xl sm:right-6 sm:top-6 sm:p-4"
              >
                <div class="flex items-center gap-3">
                  <div
                    class="status-check flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full text-sm font-black shadow-lg"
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
              <div
                class="glass-card dashboard-badge absolute bottom-4 left-4 rounded-3xl px-5 py-4 shadow-2xl sm:bottom-6 sm:left-6 sm:px-6 sm:py-5"
              >
                <div class="font-display mb-0.5 text-3xl font-black text-white sm:text-4xl">
                  98.5%
                </div>
                <div class="text-xs font-bold leading-tight text-cyan-100/80">
                  Rata-rata Kehadiran Global
                </div>
                <div class="mt-2 flex gap-1">
                  <div
                    v-for="i in 5"
                    :key="i"
                    class="h-1 rounded-full"
                    :class="i <= 4 ? 'attendance-bar flex-[2]' : 'bg-white/20 flex-[1]'"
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
    <section class="trusted-section border-b px-5 py-14 sm:px-6 lg:px-10" data-reveal>
      <div class="mx-auto max-w-7xl text-center">
        <p class="section-eyebrow mb-10 text-xs font-black uppercase tracking-[0.3em]">
          Dipercaya oleh banyak lembaga pendidikan
        </p>
        <div class="flex flex-wrap items-center justify-center gap-10 lg:gap-16">
          <div class="school-marquee w-full overflow-hidden">
            <div class="school-marquee-inner flex gap-6">
              <div class="relative w-full min-w-0 overflow-hidden">
                <!-- Marquee Text -->
                <marquee-text :duration="60" :loop="true" :pause-on-hover="true" class="w-full">
                  <div class="flex gap-4">
                    <a
                      v-for="school in schoolLogos"
                      :key="school.name"
                      class="school-logo-item group mr-8 flex flex-row items-center gap-3 rounded-xl px-2 py-2"
                      :href="school.url"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <img
                        :src="school.logo"
                        :alt="school.name"
                        class="school-logo h-7 w-auto object-contain transition-all duration-500"
                      />
                      <span
                        class="school-logo-name font-display text-xl font-normal tracking-widest"
                      >
                        {{ school.name }}
                      </span>
                    </a>
                  </div>
                </marquee-text>

                <!-- Fade overlay kiri -->
                <div
                  class="school-fade school-fade--left pointer-events-none absolute inset-y-0 left-0 w-16"
                ></div>
                <!-- Fade overlay kanan -->
                <div
                  class="school-fade school-fade--right pointer-events-none absolute inset-y-0 right-0 w-16"
                ></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- FITUR / KEUNGGULAN -->
    <section id="fitur" class="features-section px-5 py-24 sm:px-6 sm:py-28 lg:px-10" data-reveal>
      <div class="mx-auto max-w-7xl">
        <div class="mb-16 text-center sm:mb-20">
          <div
            class="section-badge mb-5 inline-block rounded-full px-5 py-2 text-xs font-black uppercase tracking-widest"
          >
            Keunggulan Kami
          </div>
          <h2 class="section-title font-display mb-6 text-4xl font-black leading-tight lg:text-6xl">
            Satu Platform,<br /><span class="title-accent">Ribuan Sekolah</span>
          </h2>
          <p class="section-copy mx-auto max-w-2xl text-base font-medium sm:text-lg">
            Dirancang untuk skalabilitas masif dengan kontrol sentralisasi penuh bagi administrator
            masing-masing sekolah.
          </p>
        </div>

        <div class="grid gap-6 md:grid-cols-3 lg:gap-8">
          <div
            v-for="feat in features"
            :key="feat.title"
            class="feature-card card-hover group relative overflow-hidden rounded-[2rem] p-7 sm:p-9"
            :class="{ 'feature-card--featured': feat.dark }"
          >
            <div
              class="feature-decoration absolute -mr-10 -mt-10 right-0 top-0 h-36 w-36 rounded-bl-full transition-transform duration-300 group-hover:scale-125"
            ></div>
            <div
              class="feature-icon relative mb-8 flex h-16 w-16 items-center justify-center rounded-2xl"
              :class="{ 'feature-icon--featured': feat.dark }"
              v-html="feat.icon"
            ></div>
            <h3 class="mb-4 text-2xl font-black" :class="feat.dark ? 'text-white' : 'card-title'">
              {{ feat.title }}
            </h3>
            <p
              class="font-medium leading-relaxed"
              :class="feat.dark ? 'text-cyan-50/75' : 'card-copy'"
            >
              {{ feat.description }}
            </p>
          </div>
        </div>

        <!-- Extra feature grid -->
        <div class="mt-6 grid gap-6 md:grid-cols-2 lg:mt-8 lg:gap-8">
          <div
            class="feature-extra card-hover group flex flex-col items-start gap-5 rounded-[2rem] p-7 sm:flex-row sm:p-9"
          >
            <div
              class="feature-extra-icon flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl transition-all"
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
              <h4 class="card-title mb-3 text-xl font-black">Manajemen Role Berlapis</h4>
              <p class="card-copy font-medium leading-relaxed">
                Superadmin, Admin Wilayah, Admin Sekolah, Guru, dan Siswa — masing-masing dengan hak
                akses yang presisi dan terstruktur.
              </p>
            </div>
          </div>
          <div
            class="feature-extra card-hover group flex flex-col items-start gap-5 rounded-[2rem] p-7 sm:flex-row sm:p-9"
          >
            <div
              class="feature-extra-icon flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl transition-all"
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
              <h4 class="card-title mb-3 text-xl font-black">Aplikasi Mobile Flutter</h4>
              <p class="card-copy font-medium leading-relaxed">
                Aplikasi mobile khusus pegawai dengan konfigurasi per sekolah, autentikasi aman,
                pemulihan sesi, dan dashboard identitas pengguna.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- APLIKASI MOBILE -->
    <section
      id="aplikasi-mobile"
      class="mobile-product-section overflow-hidden px-5 py-24 sm:px-6 sm:py-28 lg:px-10"
      data-reveal
    >
      <div class="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-2 lg:gap-24">
        <div class="min-w-0">
          <div
            class="section-badge mb-6 inline-block rounded-full px-5 py-2 text-xs font-black uppercase tracking-widest"
          >
            Selanga Mobile
          </div>
          <h2 class="section-title font-display mb-7 text-4xl font-black leading-tight lg:text-5xl">
            Terhubung dengan Sekolah<br />
            <span class="title-accent">Langsung dari Smartphone</span>
          </h2>
          <p class="section-copy mb-9 max-w-xl text-base font-medium leading-relaxed sm:text-lg">
            Selanga Mobile dibangun dengan Flutter untuk membantu pegawai mengakses ekosistem
            sekolah melalui aplikasi yang dikonfigurasi khusus bagi sekolahnya. Identitas tenant,
            pengguna, dan sesi tetap terikat dengan aman.
          </p>

          <div class="grid gap-4 sm:grid-cols-2">
            <div class="mobile-benefit rounded-2xl p-5">
              <div
                class="mobile-benefit-icon mb-4 flex h-10 w-10 items-center justify-center rounded-xl"
              >
                <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                  />
                </svg>
              </div>
              <h3 class="card-title mb-2 font-black">Sesi Tersimpan Aman</h3>
              <p class="card-copy text-sm font-medium leading-relaxed">
                Token disimpan di secure storage, diperbarui secara terkontrol, dan dicabut saat
                pengguna keluar.
              </p>
            </div>
            <div class="mobile-benefit rounded-2xl p-5">
              <div
                class="mobile-benefit-icon mb-4 flex h-10 w-10 items-center justify-center rounded-xl"
              >
                <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5m1-12h6m-6 4h6m-5 10v-4h4v4"
                  />
                </svg>
              </div>
              <h3 class="card-title mb-2 font-black">Khusus Tiap Sekolah</h3>
              <p class="card-copy text-sm font-medium leading-relaxed">
                Satu codebase menghasilkan aplikasi dengan nama, warna, dan UUID tenant yang dikunci
                untuk sekolah tujuan.
              </p>
            </div>
          </div>
        </div>

        <div
          class="mobile-showcase relative mx-auto w-full max-w-md"
          aria-label="Pratinjau Selanga Mobile"
        >
          <div
            class="mobile-showcase-glow pointer-events-none absolute inset-8 rounded-full blur-3xl"
          ></div>
          <div class="phone-shell relative mx-auto max-w-[320px] rounded-[3rem] p-3">
            <div class="phone-screen overflow-hidden rounded-[2.4rem] p-6 sm:p-7">
              <div class="mx-auto mb-7 h-1.5 w-20 rounded-full bg-white/25"></div>
              <div class="mb-8 flex items-center gap-3">
                <img :src="selangaLogo" alt="" class="h-12 w-12 object-contain" />
                <div>
                  <div class="text-lg font-black text-white">Selanga Mobile</div>
                  <div class="text-xs font-bold text-cyan-100/70">Aplikasi Pegawai Sekolah</div>
                </div>
              </div>
              <div class="phone-card mb-4 rounded-2xl p-5">
                <div class="mb-1 text-[10px] font-black uppercase tracking-widest text-cyan-100/60">
                  Sekolah Aktif
                </div>
                <div class="font-black text-white">Tenant Terverifikasi</div>
                <div class="mt-3 flex items-center gap-2 text-xs font-bold text-cyan-50/75">
                  <span class="h-2 w-2 rounded-full bg-emerald-400"></span>
                  Sesi terlindungi
                </div>
              </div>
              <div class="grid grid-cols-2 gap-3">
                <div class="phone-stat rounded-2xl p-4">
                  <div class="mb-3 text-brand-gold">
                    <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M5.121 17.804A9 9 0 1118.879 17.804M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                  </div>
                  <div class="text-xs font-black text-white">Identitas Pegawai</div>
                </div>
                <div class="phone-stat rounded-2xl p-4">
                  <div class="mb-3 text-brand-gold">
                    <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M9 12h6m-3-3v6m8-3a8 8 0 11-16 0 8 8 0 0116 0z"
                      />
                    </svg>
                  </div>
                  <div class="text-xs font-black text-white">Siap Dikembangkan</div>
                </div>
              </div>
              <div
                class="mt-7 rounded-xl bg-brand-gold px-4 py-3 text-center text-sm font-black text-brand-navy"
              >
                Masuk ke Dashboard
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- HIERARKI AKSES -->
    <section
      class="hierarchy-section overflow-hidden px-5 py-24 sm:px-6 sm:py-28 lg:px-10"
      data-reveal
    >
      <div class="mx-auto grid max-w-7xl items-center gap-14 lg:grid-cols-2 lg:gap-24">
        <!-- Cards Visual -->
        <div class="relative">
          <div class="grid grid-cols-2 gap-4 sm:gap-6">
            <div
              class="access-card access-card--navy card-hover mt-8 flex min-h-[240px] flex-col justify-between rounded-[1.75rem] p-5 sm:mt-12 sm:min-h-0 sm:aspect-square sm:rounded-[2.5rem] sm:p-8"
            >
              <div
                class="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-sm font-black text-white"
              >
                AS
              </div>
              <div>
                <div class="mb-1 text-[10px] font-black uppercase tracking-widest text-cyan-200/65">
                  Level 1
                </div>
                <h4 class="text-lg font-black text-white sm:text-xl">Admin Sekolah</h4>
                <p class="mt-1 text-xs font-bold text-cyan-100/65">
                  Panel Administrator Masing-masing Sekolah
                </p>
              </div>
            </div>
            <div
              class="access-card access-card--light card-hover -mt-4 flex min-h-[240px] flex-col justify-between rounded-[1.75rem] p-5 sm:-mt-6 sm:min-h-0 sm:aspect-square sm:rounded-[2.5rem] sm:p-8"
            >
              <div
                class="access-icon flex h-12 w-12 items-center justify-center rounded-2xl text-sm font-black"
              >
                GS
              </div>
              <div>
                <div class="mb-1 text-[10px] font-black uppercase tracking-widest text-brand-blue">
                  Level 2
                </div>
                <h4 class="card-title text-lg font-black sm:text-xl">Guru/Staff</h4>
                <p class="card-copy mt-1 text-xs font-bold">Catat Absensi Guru/Staf dan Siswa</p>
              </div>
            </div>
          </div>
          <div
            class="hierarchy-glow pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[130%] w-[130%] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
          ></div>
        </div>

        <!-- Text -->
        <div class="min-w-0">
          <div
            class="section-badge mb-6 inline-block rounded-full px-5 py-2 text-xs font-black uppercase tracking-widest"
          >
            Hierarki Akses
          </div>
          <h2 class="section-title font-display mb-8 text-4xl font-black leading-tight lg:text-5xl">
            Kontrol yang Terstruktur & <span class="title-accent">Aman</span>
          </h2>
          <p class="section-copy mb-9 text-base font-medium leading-relaxed sm:text-lg">
            Dari Administrator sekolah hingga guru di kelas — setiap pengguna memiliki ruang akses
            yang presisi berdasarkan level perannya. Tidak ada yang bisa melampaui batasnya.
          </p>
          <div class="space-y-6">
            <div class="flex items-start gap-4 sm:gap-5">
              <div
                class="access-number flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl font-black"
              >
                1
              </div>
              <div>
                <h5 class="card-title mb-1 text-lg font-black">Panel Admin Sekolah</h5>
                <p class="card-copy text-sm font-medium leading-relaxed">
                  Admin Sekolah, Guru, dan Siswa beroperasi mandiri di panel sekolah masing-masing.
                </p>
              </div>
            </div>
            <div class="flex items-start gap-4 sm:gap-5">
              <div
                class="access-number flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl font-black"
              >
                2
              </div>
              <div>
                <h5 class="card-title mb-1 text-lg font-black">Panel Guru/Staff</h5>
                <p class="card-copy text-sm font-medium leading-relaxed">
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
      class="contact-section relative overflow-hidden px-5 py-24 sm:px-6 sm:py-28 lg:px-10"
      data-reveal
    >
      <div class="contact-orb contact-orb--top pointer-events-none"></div>
      <div class="contact-orb contact-orb--bottom pointer-events-none"></div>
      <div class="contact-petal pointer-events-none"></div>

      <div class="relative z-10 mx-auto max-w-7xl">
        <div class="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
          <!-- Left Content -->
          <div class="min-w-0">
            <div
              class="contact-badge mb-6 inline-block rounded-full px-5 py-2 text-xs font-black uppercase tracking-widest"
            >
              Hubungi Kami
            </div>
            <h2 class="font-display mb-6 text-4xl font-black leading-tight text-white lg:text-5xl">
              Tertarik Menggunakan <span class="contact-highlight">Selanga?</span>
            </h2>
            <p class="on-dark-copy mb-6 text-base font-medium leading-relaxed sm:text-lg">
              Kami memahami bahwa setiap sekolah memiliki kebutuhan unik. Tim kami siap berdiskusi
              dengan Anda untuk menemukan solusi terbaik — mulai dari fitur yang dibutuhkan,
              kapasitas pengguna, hingga dukungan teknis yang sesuai.
            </p>
            <p class="on-dark-muted mb-10 font-medium leading-relaxed">
              Tidak perlu khawatir soal biaya di awal. Hubungi kami dulu, ceritakan kebutuhan Anda,
              dan kami akan menyusun penawaran yang paling tepat untuk institusi Anda.
            </p>

            <!-- Keunggulan singkat -->
            <div class="space-y-5 mb-12">
              <div class="flex items-start gap-4">
                <div
                  class="contact-benefit-icon flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl"
                >
                  <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                  <p class="on-dark-muted text-sm font-medium">
                    Tim kami dengan senang hati membantu Anda memahami platform Selanga tanpa biaya.
                  </p>
                </div>
              </div>
              <div class="flex items-start gap-4">
                <div
                  class="contact-benefit-icon flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl"
                >
                  <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                  <p class="on-dark-muted text-sm font-medium">
                    Paket disesuaikan dengan jumlah siswa, dan fitur yang Anda butuhkan.
                  </p>
                </div>
              </div>
              <div class="flex items-start gap-4">
                <div
                  class="contact-benefit-icon flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl"
                >
                  <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
                  <p class="on-dark-muted text-sm font-medium">
                    Kami bantu proses onboarding, migrasi data, hingga pelatihan penggunaan sistem.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <!-- Right: Contact Card -->
          <div class="contact-card rounded-[2rem] p-6 sm:p-9 lg:rounded-[3rem] lg:p-12">
            <h3 class="card-title font-display mb-3 text-2xl font-black">Hubungi Tim Kami</h3>
            <p class="card-copy mb-8 text-sm font-medium sm:mb-10">
              Isi formulir di bawah atau hubungi kami langsung melalui kanal yang tersedia.
            </p>

            <form class="space-y-5">
              <div>
                <label for="contact-name" class="contact-label mb-1.5 block text-sm font-bold"
                  >Nama Lengkap</label
                >
                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  autocomplete="name"
                  placeholder="Masukkan nama Anda"
                  class="contact-input w-full rounded-2xl px-5 py-4 text-sm font-medium"
                />
              </div>
              <div>
                <label for="contact-school" class="contact-label mb-1.5 block text-sm font-bold"
                  >Nama Sekolah / Instansi</label
                >
                <input
                  id="contact-school"
                  name="school"
                  type="text"
                  autocomplete="organization"
                  placeholder="Contoh: SMKN 1 Karang Baru"
                  class="contact-input w-full rounded-2xl px-5 py-4 text-sm font-medium"
                />
              </div>
              <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label for="contact-email" class="contact-label mb-1.5 block text-sm font-bold"
                    >Email</label
                  >
                  <input
                    id="contact-email"
                    name="email"
                    type="email"
                    autocomplete="email"
                    placeholder="email@instansi.id"
                    class="contact-input w-full rounded-2xl px-5 py-4 text-sm font-medium"
                  />
                </div>
                <div>
                  <label for="contact-phone" class="contact-label mb-1.5 block text-sm font-bold"
                    >No. WhatsApp</label
                  >
                  <input
                    id="contact-phone"
                    name="phone"
                    type="tel"
                    autocomplete="tel"
                    placeholder="08xxxxxxxxxx"
                    class="contact-input w-full rounded-2xl px-5 py-4 text-sm font-medium"
                  />
                </div>
              </div>
              <div>
                <label for="contact-message" class="contact-label mb-1.5 block text-sm font-bold"
                  >Pesan (Opsional)</label
                >
                <textarea
                  id="contact-message"
                  name="message"
                  rows="3"
                  placeholder="Ceritakan kebutuhan sekolah Anda..."
                  class="contact-input w-full resize-none rounded-2xl px-5 py-4 text-sm font-medium"
                ></textarea>
              </div>
              <button
                type="submit"
                class="cta-gold w-full rounded-2xl px-5 py-5 text-base font-black"
              >
                Kirim Pesan Sekarang →
              </button>
            </form>

            <div
              class="contact-divider mt-8 grid grid-cols-1 gap-5 border-t pt-8 sm:grid-cols-2 sm:gap-6"
            >
              <div class="flex items-center gap-3">
                <div
                  class="contact-info-icon flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl"
                >
                  <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                </div>
                <div>
                  <div class="contact-info-label text-[10px] font-black uppercase tracking-wider">
                    Email
                  </div>
                  <div class="card-title text-sm font-bold">info@selanga.id</div>
                </div>
              </div>
              <div class="flex items-center gap-3">
                <div
                  class="contact-info-icon flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl"
                >
                  <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                    />
                  </svg>
                </div>
                <div>
                  <div class="contact-info-label text-[10px] font-black uppercase tracking-wider">
                    WhatsApp
                  </div>
                  <div class="card-title text-sm font-bold">0852-xxxx-xxxx</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- TENTANG -->
    <section
      id="tentang"
      class="about-section overflow-hidden px-5 py-24 sm:px-6 sm:py-28 lg:px-10"
      data-reveal
    >
      <div class="mx-auto max-w-7xl">
        <div class="grid items-center gap-14 lg:grid-cols-2 lg:gap-24">
          <div class="min-w-0">
            <div
              class="section-badge mb-6 inline-block rounded-full px-5 py-2 text-xs font-black uppercase tracking-widest"
            >
              Tentang selanga
            </div>
            <h2
              class="section-title font-display mb-8 text-4xl font-black leading-tight lg:text-5xl"
            >
              Mengapa Memilih <span class="title-accent">selanga?</span>
            </h2>
            <p class="section-copy mb-6 text-base font-medium leading-relaxed sm:text-lg">
              selanga lahir dari kebutuhan nyata — sistem absensi yang mudah, andal, dan bisa
              melayani banyak sekolah sekaligus. Dibangun oleh tim engineer pendidikan Indonesia
              untuk Indonesia.
            </p>
            <p class="section-copy mb-10 font-medium leading-relaxed">
              Kami percaya bahwa data kehadiran yang akurat adalah fondasi utama manajemen
              pendidikan yang baik. Dengan selanga, tidak ada lagi absensi manual yang rentan
              manipulasi.
            </p>
            <div class="grid grid-cols-2 gap-4 sm:gap-6">
              <div class="about-stat rounded-3xl p-5 sm:p-7">
                <div class="font-display card-title mb-1 text-4xl font-black">2+</div>
                <div class="card-copy text-sm font-bold">Tahun Pengembangan</div>
              </div>
              <div class="about-stat about-stat--gold rounded-3xl p-5 sm:p-7">
                <div class="font-display mb-1 text-4xl font-black text-brand-navy">100%</div>
                <div class="text-sm font-bold text-brand-navy-deep">Buatan Indonesia</div>
              </div>
            </div>
          </div>

          <div class="relative">
            <div class="tech-card rounded-[2rem] p-6 sm:p-9 lg:rounded-[3rem] lg:p-10">
              <h3 class="card-title font-display mb-8 text-2xl font-black">
                Teknologi yang Digunakan
              </h3>
              <div class="space-y-6">
                <div
                  v-for="tech in [
                    { name: 'Backend: Express & Node.js', pct: 100 },
                    { name: 'Frontend: Vue 3 + TypeScript', pct: 100 },
                    { name: 'Styling: Tailwind CSS', pct: 100 },
                    { name: 'Database: PostgreSQL', pct: 100 },
                    { name: 'Mobile: Flutter', pct: 100 },
                  ]"
                  :key="tech.name"
                >
                  <div class="mb-2 flex items-center justify-between gap-3">
                    <span class="card-title text-sm font-black">{{ tech.name }}</span>
                    <span
                      class="text-brand-blue flex-shrink-0 text-[10px] font-black uppercase tracking-wide sm:text-xs"
                      >Production Ready</span
                    >
                  </div>
                  <div class="tech-track h-2 overflow-hidden rounded-full">
                    <div class="tech-progress animate-pulse-bar h-full w-full rounded-full"></div>
                  </div>
                </div>
              </div>
            </div>
            <div
              class="about-glow pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[120%] w-[120%] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[80px]"
            ></div>
          </div>
        </div>
      </div>
    </section>

    <!-- FAQ -->
    <section id="faq" class="faq-section px-5 py-24 sm:px-6 sm:py-28 lg:px-10" data-reveal>
      <div class="mx-auto max-w-4xl">
        <div class="mb-14 text-center sm:mb-16">
          <div
            class="section-badge mb-5 inline-block rounded-full px-5 py-2 text-xs font-black uppercase tracking-widest"
          >
            FAQ
          </div>
          <h2 class="section-title font-display text-4xl font-black lg:text-5xl">
            Ada Pertanyaan?
          </h2>
        </div>

        <div class="space-y-4">
          <div
            v-for="(faq, i) in faqs"
            :key="i"
            class="faq-item overflow-hidden rounded-2xl transition-all duration-300 sm:rounded-3xl"
            :class="{ 'faq-item--open': activeFaq === i }"
          >
            <button
              :id="`faq-question-${i}`"
              type="button"
              class="faq-trigger group flex w-full items-center justify-between gap-5 p-5 text-left sm:gap-6 sm:p-7 lg:p-8"
              :aria-expanded="activeFaq === i"
              :aria-controls="`faq-answer-${i}`"
              @click="toggleFaq(i)"
            >
              <span class="card-title text-base font-black transition-colors sm:text-lg">{{
                faq.q
              }}</span>
              <span
                class="faq-icon flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl transition-all"
                aria-hidden="true"
              >
                <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2.5"
                    d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                  />
                </svg>
              </span>
            </button>
            <div
              v-if="activeFaq === i"
              :id="`faq-answer-${i}`"
              class="px-5 pb-5 sm:px-7 sm:pb-7 lg:px-8 lg:pb-8"
              role="region"
              :aria-labelledby="`faq-question-${i}`"
            >
              <p class="card-copy max-w-3xl pr-10 font-medium leading-relaxed">{{ faq.a }}</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- CTA SECTION -->
    <section class="overflow-hidden bg-white px-5 py-24 sm:px-6 sm:py-28 lg:px-10" data-reveal>
      <div class="mx-auto max-w-5xl">
        <div
          class="final-cta relative overflow-hidden rounded-[2rem] px-5 py-14 text-center sm:rounded-[3rem] sm:px-10 sm:py-16 lg:px-16"
        >
          <div class="digital-grid absolute inset-0 opacity-60 pointer-events-none"></div>
          <div class="final-cta-orb final-cta-orb--top pointer-events-none"></div>
          <div class="final-cta-orb final-cta-orb--bottom pointer-events-none"></div>
          <div class="final-cta-petal pointer-events-none"></div>
          <div class="relative z-10">
            <div
              class="mb-8 inline-block rounded-full border border-white/25 bg-white/10 px-5 py-2 text-xs font-black uppercase tracking-widest text-white"
            >
              Siap Memulai?
            </div>
            <h2
              class="font-display mb-6 text-3xl font-black leading-tight text-white sm:text-4xl lg:text-6xl"
            >
              Bergabunglah dengan<br /><span class="final-cta-highlight">500+ Sekolah</span>
            </h2>
            <p class="on-dark-copy mx-auto mb-9 max-w-2xl text-lg font-medium sm:text-xl">
              Transformasi digital manajemen kehadiran sekolah Anda dimulai dari satu langkah.
            </p>
            <div class="flex flex-wrap justify-center gap-3 sm:gap-4">
              <router-link
                to="/login"
                class="cta-gold inline-flex min-h-14 items-center rounded-2xl px-7 py-4 text-base font-black sm:px-10 sm:py-5 sm:text-lg"
              >
                Mulai Gratis Sekarang →
              </router-link>
              <a
                href="#fitur"
                class="cta-outline inline-flex min-h-14 items-center rounded-2xl px-7 py-4 text-base font-bold sm:px-10 sm:py-5 sm:text-lg"
              >
                Pelajari Lebih Lanjut
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- FOOTER -->
    <footer
      class="footer-section relative overflow-hidden px-5 py-16 text-white sm:px-6 sm:py-20 lg:px-10"
    >
      <div class="digital-grid absolute inset-0 opacity-50 pointer-events-none"></div>
      <div class="footer-glow footer-glow--cyan pointer-events-none"></div>
      <div class="footer-glow footer-glow--blue pointer-events-none"></div>
      <div class="footer-petal pointer-events-none"></div>

      <div class="relative z-10 mx-auto max-w-7xl">
        <div class="mb-14 grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-4">
          <div class="col-span-2 lg:col-span-1">
            <div class="flex items-center gap-3 mb-6">
              <span class="footer-logo-surface">
                <img :src="selangaLogo" alt="Logo Selanga" class="footer-logo object-contain" />
              </span>
              <div>
                <span class="font-display block text-xl font-black leading-none tracking-tight"
                  >Selanga</span
                >
                <span
                  class="mt-1 block text-[9px] font-black uppercase tracking-[0.2em] text-cyan-300"
                  >Administrator</span
                >
              </div>
            </div>
            <p class="on-dark-muted mb-8 max-w-sm text-sm font-medium leading-relaxed">
              Sistem manajemen kehadiran sekolah berbasis multisite terbaik untuk efisiensi
              pendidikan di era digital.
            </p>
            <div class="flex gap-3">
              <a
                href="#"
                aria-label="Facebook Selanga"
                class="footer-social flex h-11 w-11 items-center justify-center rounded-xl"
              >
                <svg
                  class="h-[18px] w-[18px]"
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path
                    d="M14 8h3V4h-3c-3.314 0-6 2.686-6 6v2H5v4h3v8h4v-8h3l1-4h-4V9c0-.551.449-1 1-1z"
                  />
                </svg>
              </a>
              <a
                href="#"
                aria-label="Instagram Selanga"
                class="footer-social flex h-11 w-11 items-center justify-center rounded-xl"
              >
                <svg
                  class="h-[18px] w-[18px]"
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.8"
                >
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a
                href="#"
                aria-label="X Selanga"
                class="footer-social flex h-11 w-11 items-center justify-center rounded-xl"
              >
                <svg
                  class="h-[17px] w-[17px]"
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path
                    d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24h-6.657l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77z"
                  />
                </svg>
              </a>
            </div>
          </div>
          <div>
            <h4 class="footer-heading mb-6 text-sm font-black uppercase tracking-widest">
              Navigasi
            </h4>
            <ul class="on-dark-copy space-y-3 text-sm font-bold">
              <li>
                <a href="#beranda" class="footer-link">Beranda</a>
              </li>
              <li>
                <a href="#fitur" class="footer-link">Fitur Unggulan</a>
              </li>
              <li>
                <a href="#hubungi" class="footer-link">Hubungi Kami</a>
              </li>
              <li>
                <a href="#tentang" class="footer-link">Tentang Kami</a>
              </li>
              <li>
                <a href="#faq" class="footer-link">FAQ</a>
              </li>
            </ul>
          </div>
          <div>
            <h4 class="footer-heading mb-6 text-sm font-black uppercase tracking-widest">Produk</h4>
            <ul class="on-dark-copy space-y-3 text-sm font-bold">
              <li>
                <a href="#" class="footer-link">Panel Admin Sekolah</a>
              </li>
              <li>
                <a href="#" class="footer-link">Panel Guru/Staff</a>
              </li>
              <li>
                <a href="#aplikasi-mobile" class="footer-link">Aplikasi Mobile Pegawai</a>
              </li>
            </ul>
          </div>
          <div>
            <h4 class="footer-heading mb-6 text-sm font-black uppercase tracking-widest">
              Dukungan
            </h4>
            <ul class="on-dark-copy space-y-3 text-sm font-bold">
              <li>
                <a href="#" class="footer-link">Dokumentasi API</a>
              </li>
              <li>
                <a href="#" class="footer-link">Pusat Bantuan</a>
              </li>
              <li>
                <a href="#" class="footer-link">Syarat & Ketentuan</a>
              </li>
              <li>
                <a href="#" class="footer-link">Kebijakan Privasi</a>
              </li>
            </ul>
          </div>
        </div>

        <div
          class="footer-bottom flex flex-col items-center justify-between gap-4 border-t pt-8 text-center text-[10px] font-black uppercase tracking-[0.15em] sm:text-[11px] md:flex-row md:text-left"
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
  font-family: 'Satoshi', sans-serif;
}
.font-body {
  font-family: 'Satoshi', sans-serif;
}

.landing-page {
  --brand-navy: #082d78;
  --brand-navy-deep: #051e52;
  --brand-blue: #075bcb;
  --brand-cyan: #04aeea;
  --brand-gold: #ffc928;
  --brand-orange: #f59e0b;
  --brand-sky-soft: #eff8ff;
  --brand-warm-soft: #fffcf5;
  --brand-ink: #10213f;
  --brand-muted: #5f6f86;
  --brand-border: rgba(7, 91, 203, 0.12);
  --brand-card-shadow: 0 18px 45px rgba(8, 45, 120, 0.08);
  --brand-card-shadow-hover: 0 26px 60px rgba(5, 30, 82, 0.14);

  max-width: 100%;
  overflow-x: clip;
  color: var(--brand-ink);
  background: #ffffff;
}

.landing-page :where(a, button, input, textarea):focus-visible {
  outline: 3px solid var(--brand-cyan);
  outline-offset: 3px;
  box-shadow: 0 0 0 5px var(--brand-navy);
}

.landing-nav {
  border-bottom: 1px solid transparent;
  transition:
    background-color 0.3s ease,
    box-shadow 0.3s ease,
    border-color 0.3s ease;
}

.landing-nav.is-scrolled {
  border-color: var(--brand-border);
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 12px 36px rgba(5, 30, 82, 0.1);
  backdrop-filter: blur(20px);
}

.brand-link {
  min-width: 0;
  border-radius: 16px;
}

.brand-logo-surface,
.footer-logo-surface {
  display: flex;
  width: 52px;
  height: 52px;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border: 1px solid rgba(4, 174, 234, 0.35);
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.96);
  box-shadow: 0 8px 24px rgba(5, 30, 82, 0.16);
  transition:
    width 0.3s ease,
    height 0.3s ease;
}

.brand-logo-surface {
  overflow: visible;
  border-color: transparent;
  border-radius: 0;
  background: transparent;
  box-shadow: none;
  filter: drop-shadow(0 3px 8px rgba(5, 30, 82, 0.32));
}

.brand-logo {
  width: 100%;
  height: 100%;
}

.brand-name {
  color: #ffffff;
  transition: color 0.3s ease;
}

.brand-caption {
  color: rgba(255, 255, 255, 0.62);
  transition: color 0.3s ease;
}

.landing-nav.is-scrolled .brand-logo-surface {
  width: 48px;
  height: 48px;
}

.landing-nav.is-scrolled .brand-name {
  color: var(--brand-navy-deep);
}

.landing-nav.is-scrolled .brand-caption {
  color: var(--brand-blue);
}

.nav-link {
  position: relative;
  display: inline-flex;
  min-height: 44px;
  align-items: center;
  border-radius: 10px;
  color: rgba(255, 255, 255, 0.78);
  transition: color 0.25s ease;
}

.nav-link::after {
  position: absolute;
  right: 0;
  bottom: 5px;
  left: 0;
  height: 2px;
  border-radius: 2px;
  background: linear-gradient(90deg, var(--brand-gold), var(--brand-orange));
  content: '';
  transform: scaleX(0);
  transform-origin: right;
  transition: transform 0.25s ease;
}

.nav-link:hover,
.landing-nav.is-scrolled .nav-link:hover {
  color: #ffffff;
}

.landing-nav.is-scrolled .nav-link {
  color: var(--brand-muted);
}

.nav-link:hover::after,
.nav-link:focus-visible::after {
  transform: scaleX(1);
  transform-origin: left;
}

.mobile-menu-toggle {
  border: 1px solid rgba(255, 255, 255, 0.22);
  color: #ffffff;
  background: rgba(255, 255, 255, 0.08);
  transition:
    color 0.25s ease,
    background-color 0.25s ease,
    border-color 0.25s ease;
}

.landing-nav.is-scrolled .mobile-menu-toggle {
  border-color: var(--brand-border);
  color: var(--brand-navy-deep);
  background: var(--brand-sky-soft);
}

.mobile-menu {
  max-height: calc(100dvh - 6rem);
  overflow-y: auto;
  border: 1px solid var(--brand-border);
  background: #ffffff;
  box-shadow: 0 24px 60px rgba(5, 30, 82, 0.18);
}

.mobile-nav-link {
  display: flex;
  min-height: 48px;
  align-items: center;
  border-bottom: 1px solid var(--brand-border);
  border-radius: 10px;
  padding: 0.65rem 0.75rem;
  color: var(--brand-navy-deep);
  font-size: 0.875rem;
  font-weight: 700;
  transition:
    color 0.2s ease,
    background-color 0.2s ease;
}

.mobile-nav-link:hover {
  color: var(--brand-blue);
  background: var(--brand-sky-soft);
}

.cta-gold,
.cta-outline {
  transition:
    transform 0.25s ease,
    box-shadow 0.25s ease,
    background-color 0.25s ease,
    border-color 0.25s ease,
    color 0.25s ease;
}

.cta-gold {
  border: 1px solid rgba(245, 158, 11, 0.35);
  color: var(--brand-navy-deep);
  background: linear-gradient(135deg, var(--brand-gold), #ffdc63 68%, #f7bb25);
  box-shadow: 0 14px 30px rgba(245, 158, 11, 0.22);
}

.cta-gold:hover {
  transform: translateY(-2px);
  box-shadow: 0 18px 38px rgba(245, 158, 11, 0.3);
}

.cta-outline {
  border: 2px solid rgba(255, 255, 255, 0.32);
  color: #ffffff;
  background: rgba(255, 255, 255, 0.05);
}

.cta-outline:hover {
  border-color: rgba(255, 255, 255, 0.8);
  background: rgba(255, 255, 255, 0.12);
}

.hero-bg {
  background:
    radial-gradient(circle at 78% 28%, rgba(4, 174, 234, 0.2), transparent 28rem),
    linear-gradient(135deg, var(--brand-navy-deep) 0%, var(--brand-navy) 56%, #0647a8 100%);
}

.digital-grid {
  opacity: 0.24;
  background-image:
    linear-gradient(rgba(4, 174, 234, 0.12) 1px, transparent 1px),
    linear-gradient(90deg, rgba(4, 174, 234, 0.12) 1px, transparent 1px);
  background-size: 34px 34px;
  mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.9), transparent 92%);
}

.hero-glow {
  position: absolute;
  border-radius: 999px;
  filter: blur(90px);
}

.hero-glow--cyan {
  top: -15rem;
  right: -13rem;
  width: 42rem;
  height: 42rem;
  background: rgba(4, 174, 234, 0.22);
}

.hero-glow--blue {
  bottom: -17rem;
  left: -12rem;
  width: 34rem;
  height: 34rem;
  background: rgba(7, 91, 203, 0.34);
}

.hero-petal {
  position: absolute;
  width: 18rem;
  height: 8rem;
  border: 1px solid rgba(255, 201, 40, 0.18);
  border-radius: 68% 18% 65% 24%;
  background: linear-gradient(120deg, rgba(255, 201, 40, 0.1), rgba(4, 174, 234, 0.04));
}

.hero-petal--one {
  top: 14%;
  left: -7rem;
  transform: rotate(-24deg);
}

.hero-petal--two {
  right: -7rem;
  bottom: 18%;
  transform: rotate(152deg);
}

.hero-petal--three {
  top: 34%;
  right: 23%;
  width: 10rem;
  height: 4.5rem;
  opacity: 0.45;
  transform: rotate(76deg);
}

.hero-eyebrow {
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.1);
}

.status-dot {
  background: #60e6a0;
  box-shadow: 0 0 0 5px rgba(96, 230, 160, 0.12);
  animation: status-pulse 2.4s ease-in-out infinite;
}

.headline-accent {
  color: var(--brand-gold);
  background: linear-gradient(92deg, #ffe77d 0%, var(--brand-gold) 48%, #ffb62e 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}

.hero-eyebrow,
.hero-bg h1,
.hero-bg p {
  overflow-wrap: anywhere;
}

.dashboard-glow {
  background: rgba(4, 174, 234, 0.25);
}

.dashboard-frame {
  background: rgba(5, 30, 82, 0.9);
  box-shadow: 0 40px 80px -18px rgba(0, 0, 0, 0.48);
}

.dashboard-overlay {
  background: linear-gradient(
    to top,
    rgba(5, 30, 82, 0.86) 0%,
    rgba(5, 30, 82, 0.16) 52%,
    transparent 100%
  );
}

.glass-card {
  border: 1px solid rgba(255, 255, 255, 0.24);
  background: rgba(5, 30, 82, 0.48);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12);
  backdrop-filter: blur(16px);
}

.status-check {
  color: var(--brand-navy-deep);
  background: var(--brand-gold);
  box-shadow: 0 10px 24px rgba(255, 201, 40, 0.24);
}

.attendance-bar {
  background: var(--brand-cyan);
}

.trusted-section {
  border-color: var(--brand-border);
  background: #ffffff;
}

.section-eyebrow {
  color: var(--brand-muted);
}

.school-marquee {
  mask-image: linear-gradient(90deg, transparent, #000 8%, #000 92%, transparent);
}

.school-logo-item {
  min-height: 48px;
  border-radius: 12px;
  transition: background-color 0.25s ease;
}

.school-logo-item:hover {
  background: var(--brand-sky-soft);
}

.school-logo {
  filter: grayscale(100%);
  opacity: 0.48;
}

.school-logo-name {
  color: #b8c3d4;
  transition: color 0.25s ease;
}

.school-logo-item:hover .school-logo,
.school-logo-item:focus-visible .school-logo {
  filter: grayscale(0%);
  opacity: 1;
}

.school-logo-item:hover .school-logo-name,
.school-logo-item:focus-visible .school-logo-name {
  color: var(--brand-ink);
}

.school-fade--left {
  background: linear-gradient(to right, #ffffff, rgba(255, 255, 255, 0));
}

.school-fade--right {
  background: linear-gradient(to left, #ffffff, rgba(255, 255, 255, 0));
}

.features-section {
  border-top: 1px solid rgba(7, 91, 203, 0.05);
  background:
    radial-gradient(circle at 12% 12%, rgba(4, 174, 234, 0.09), transparent 24rem),
    linear-gradient(180deg, #ffffff 0%, var(--brand-sky-soft) 100%);
}

.section-badge {
  border: 1px solid rgba(7, 91, 203, 0.12);
  color: var(--brand-blue);
  background: rgba(4, 174, 234, 0.1);
}

.section-title,
.card-title {
  color: var(--brand-ink);
}

.title-accent,
.text-brand-blue {
  color: var(--brand-blue);
}

.text-brand-navy {
  color: var(--brand-navy);
}

.text-brand-navy-deep {
  color: var(--brand-navy-deep);
}

.text-brand-gold {
  color: var(--brand-gold);
}

.bg-brand-gold {
  background: var(--brand-gold);
}

.section-copy,
.card-copy {
  color: var(--brand-muted);
}

.on-dark-copy {
  color: rgba(239, 248, 255, 0.76);
}

.on-dark-muted {
  color: rgba(219, 240, 255, 0.62);
}

.feature-card,
.feature-extra {
  border: 1px solid var(--brand-border);
  background: rgba(255, 255, 255, 0.94);
  box-shadow: var(--brand-card-shadow);
}

.feature-card--featured {
  border-color: rgba(4, 174, 234, 0.28);
  background:
    radial-gradient(circle at 100% 0%, rgba(4, 174, 234, 0.17), transparent 16rem),
    linear-gradient(145deg, var(--brand-navy-deep), var(--brand-navy));
  box-shadow: 0 22px 50px rgba(5, 30, 82, 0.2);
}

.feature-decoration {
  background: rgba(4, 174, 234, 0.08);
}

.feature-card--featured .feature-decoration {
  background: rgba(255, 255, 255, 0.06);
}

.feature-icon,
.feature-extra-icon {
  color: #ffffff;
  background: var(--brand-blue);
  box-shadow: 0 12px 25px rgba(7, 91, 203, 0.22);
}

.feature-icon--featured {
  color: var(--brand-navy-deep);
  background: var(--brand-gold);
  box-shadow: 0 12px 28px rgba(255, 201, 40, 0.2);
}

.feature-extra:hover .feature-extra-icon,
.feature-extra:focus-within .feature-extra-icon {
  background: var(--brand-navy);
  transform: translateY(-2px);
}

.mobile-product-section {
  border-top: 1px solid var(--brand-border);
  border-bottom: 1px solid var(--brand-border);
  background:
    radial-gradient(circle at 85% 20%, rgba(255, 201, 40, 0.13), transparent 24rem),
    linear-gradient(145deg, var(--brand-warm-soft), #ffffff 56%, var(--brand-sky-soft));
}

.mobile-benefit {
  border: 1px solid var(--brand-border);
  background: rgba(255, 255, 255, 0.88);
  box-shadow: 0 14px 34px rgba(5, 30, 82, 0.08);
}

.mobile-benefit-icon {
  color: var(--brand-navy-deep);
  background: var(--brand-gold);
}

.mobile-showcase-glow {
  background: rgba(4, 174, 234, 0.22);
}

.phone-shell {
  border: 1px solid rgba(4, 174, 234, 0.28);
  background: var(--brand-navy-deep);
  box-shadow: 0 35px 75px rgba(5, 30, 82, 0.3);
}

.phone-screen {
  min-height: 540px;
  background:
    radial-gradient(circle at 90% 8%, rgba(4, 174, 234, 0.25), transparent 13rem),
    linear-gradient(155deg, var(--brand-navy), var(--brand-navy-deep));
}

.phone-card,
.phone-stat {
  border: 1px solid rgba(255, 255, 255, 0.13);
  background: rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(12px);
}

.hierarchy-section {
  background: #ffffff;
}

.access-card {
  border: 1px solid var(--brand-border);
  box-shadow: var(--brand-card-shadow);
}

.access-card--navy {
  border-color: rgba(4, 174, 234, 0.2);
  background:
    radial-gradient(circle at 105% 5%, rgba(4, 174, 234, 0.24), transparent 9rem),
    linear-gradient(145deg, var(--brand-navy-deep), var(--brand-navy));
  box-shadow: 0 22px 46px rgba(5, 30, 82, 0.18);
}

.access-card--light {
  background: var(--brand-sky-soft);
}

.access-icon,
.access-number {
  color: var(--brand-blue);
  background: rgba(4, 174, 234, 0.13);
}

.hierarchy-glow {
  background: rgba(4, 174, 234, 0.1);
}

.contact-section {
  background:
    radial-gradient(circle at 18% 25%, rgba(7, 91, 203, 0.3), transparent 25rem),
    linear-gradient(135deg, var(--brand-navy-deep) 0%, var(--brand-navy) 65%, #063a86 100%);
}

.contact-orb,
.final-cta-orb {
  position: absolute;
  border-radius: 999px;
  filter: blur(70px);
}

.contact-orb--top {
  top: -18rem;
  right: -12rem;
  width: 38rem;
  height: 38rem;
  background: rgba(4, 174, 234, 0.18);
}

.contact-orb--bottom {
  bottom: -14rem;
  left: -10rem;
  width: 28rem;
  height: 28rem;
  background: rgba(7, 91, 203, 0.3);
}

.contact-petal,
.final-cta-petal,
.footer-petal {
  position: absolute;
  width: 20rem;
  height: 7rem;
  border: 1px solid rgba(255, 201, 40, 0.12);
  border-radius: 65% 12% 62% 20%;
  background: linear-gradient(135deg, rgba(255, 201, 40, 0.08), transparent);
  transform: rotate(-32deg);
}

.contact-petal {
  right: 4%;
  bottom: 8%;
  opacity: 0.7;
}

.contact-badge {
  border: 1px solid rgba(4, 174, 234, 0.24);
  color: #b8efff;
  background: rgba(4, 174, 234, 0.12);
}

.contact-highlight {
  color: var(--brand-gold);
}

.contact-benefit-icon {
  border: 1px solid rgba(255, 201, 40, 0.22);
  color: var(--brand-gold);
  background: rgba(255, 201, 40, 0.1);
}

.contact-card {
  border: 1px solid rgba(255, 255, 255, 0.7);
  background:
    radial-gradient(circle at 100% 0%, rgba(255, 201, 40, 0.1), transparent 15rem),
    var(--brand-warm-soft);
  box-shadow: 0 40px 80px -20px rgba(0, 0, 0, 0.45);
}

.contact-label {
  color: #34445d;
}

.contact-input {
  border: 2px solid rgba(7, 91, 203, 0.1);
  color: var(--brand-ink);
  background: #f8fbff;
  transition:
    border-color 0.2s ease,
    background-color 0.2s ease,
    box-shadow 0.2s ease;
}

.contact-input::placeholder {
  color: #8b98aa;
}

.contact-input:hover {
  border-color: rgba(7, 91, 203, 0.24);
}

.contact-input:focus {
  border-color: var(--brand-blue);
  background: #ffffff;
}

.contact-divider {
  border-color: rgba(7, 91, 203, 0.1);
}

.contact-info-icon {
  color: var(--brand-blue);
  background: rgba(4, 174, 234, 0.1);
}

.contact-info-label {
  color: var(--brand-muted);
}

.about-section {
  background:
    radial-gradient(circle at 85% 40%, rgba(255, 201, 40, 0.1), transparent 20rem),
    var(--brand-warm-soft);
}

.about-stat {
  border: 1px solid var(--brand-border);
  background: #ffffff;
  box-shadow: var(--brand-card-shadow);
}

.about-stat--gold {
  border-color: rgba(245, 158, 11, 0.25);
  background: linear-gradient(135deg, var(--brand-gold), #ffdc60 72%, #ffd046);
  box-shadow: 0 18px 38px rgba(245, 158, 11, 0.16);
}

.tech-card {
  border: 1px solid var(--brand-border);
  background: rgba(255, 255, 255, 0.92);
  box-shadow: var(--brand-card-shadow);
}

.tech-track {
  background: rgba(7, 91, 203, 0.1);
}

.tech-progress {
  background: linear-gradient(90deg, var(--brand-blue), var(--brand-cyan));
}

.about-glow {
  background: rgba(255, 201, 40, 0.12);
}

.faq-section {
  background:
    radial-gradient(circle at 50% 0%, rgba(4, 174, 234, 0.1), transparent 26rem),
    var(--brand-sky-soft);
}

.faq-item {
  border: 1px solid var(--brand-border);
  background: rgba(255, 255, 255, 0.94);
  box-shadow: 0 10px 28px rgba(8, 45, 120, 0.05);
}

.faq-item:hover {
  border-color: rgba(7, 91, 203, 0.24);
  box-shadow: 0 14px 34px rgba(8, 45, 120, 0.08);
}

.faq-item--open {
  border-color: rgba(7, 91, 203, 0.28);
  background: #ffffff;
  box-shadow: 0 16px 38px rgba(8, 45, 120, 0.09);
}

.faq-trigger {
  min-height: 72px;
}

.faq-trigger:hover .card-title,
.faq-trigger:focus-visible .card-title {
  color: var(--brand-blue);
}

.faq-icon {
  color: var(--brand-blue);
  background: rgba(4, 174, 234, 0.1);
}

.faq-item--open .faq-icon {
  color: var(--brand-navy-deep);
  background: var(--brand-gold);
  transform: rotate(45deg);
}

.final-cta {
  background:
    radial-gradient(circle at 82% 18%, rgba(4, 174, 234, 0.2), transparent 18rem),
    linear-gradient(135deg, var(--brand-navy-deep), var(--brand-navy) 62%, #0750ae);
  box-shadow: 0 30px 60px rgba(8, 45, 120, 0.18);
}

.final-cta-orb--top {
  top: -12rem;
  right: -9rem;
  width: 25rem;
  height: 25rem;
  background: rgba(4, 174, 234, 0.22);
}

.final-cta-orb--bottom {
  bottom: -12rem;
  left: -8rem;
  width: 22rem;
  height: 22rem;
  background: rgba(7, 91, 203, 0.3);
}

.final-cta-petal {
  right: 4%;
  bottom: -2rem;
  opacity: 0.62;
}

.final-cta-highlight {
  color: var(--brand-gold);
}

.footer-section {
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  background:
    radial-gradient(circle at 18% 0%, rgba(7, 91, 203, 0.25), transparent 25rem),
    var(--brand-navy-deep);
}

.footer-glow {
  position: absolute;
  border-radius: 999px;
  filter: blur(90px);
}

.footer-glow--cyan {
  top: -18rem;
  right: -12rem;
  width: 35rem;
  height: 35rem;
  background: rgba(4, 174, 234, 0.12);
}

.footer-glow--blue {
  bottom: -16rem;
  left: -12rem;
  width: 30rem;
  height: 30rem;
  background: rgba(7, 91, 203, 0.2);
}

.footer-petal {
  top: 24%;
  right: 7%;
  opacity: 0.38;
}

.footer-logo-surface {
  width: 50px;
  height: 50px;
}

.footer-logo {
  width: 100%;
  height: 100%;
}

.footer-social {
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.78);
  background: rgba(255, 255, 255, 0.05);
  transition:
    color 0.2s ease,
    background-color 0.2s ease,
    border-color 0.2s ease;
}

.footer-social:hover {
  border-color: rgba(4, 174, 234, 0.36);
  color: #ffffff;
  background: rgba(7, 91, 203, 0.66);
}

.footer-heading {
  color: rgba(184, 239, 255, 0.58);
}

.footer-link {
  display: inline-flex;
  min-height: 32px;
  align-items: center;
  border-radius: 6px;
  transition:
    color 0.2s ease,
    transform 0.2s ease;
}

.footer-link:hover {
  color: #ffffff;
  transform: translateX(4px);
}

.footer-bottom {
  border-color: rgba(255, 255, 255, 0.08);
  color: rgba(239, 248, 255, 0.48);
}

.card-hover {
  transition:
    transform 0.35s cubic-bezier(0.4, 0, 0.2, 1),
    box-shadow 0.35s cubic-bezier(0.4, 0, 0.2, 1),
    border-color 0.35s ease;
}

.card-hover:hover,
.card-hover:focus-within {
  transform: translateY(-5px);
  box-shadow: var(--brand-card-shadow-hover);
}

@keyframes fade-up {
  from {
    opacity: 0;
    transform: translateY(36px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.fade-up,
.fade-up-2,
.fade-up-3,
.fade-up-4 {
  animation: fade-up 0.8s cubic-bezier(0.4, 0, 0.2, 1) both;
}

.fade-up-2 {
  animation-delay: 0.12s;
}

.fade-up-3 {
  animation-delay: 0.24s;
}

.fade-up-4 {
  animation-delay: 0.36s;
}

@keyframes status-pulse {
  0%,
  100% {
    box-shadow: 0 0 0 4px rgba(96, 230, 160, 0.1);
  }
  50% {
    box-shadow: 0 0 0 7px rgba(96, 230, 160, 0.04);
  }
}

@keyframes bounce-slow {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-10px);
  }
}

.animate-bounce-slow {
  animation: bounce-slow 4s ease-in-out infinite;
}

@keyframes pulse-bar {
  0%,
  100% {
    opacity: 1;
  }
  50% {
    opacity: 0.72;
  }
}

.animate-pulse-bar {
  animation: pulse-bar 2s ease-in-out infinite;
}

[data-reveal] {
  opacity: 0;
  transform: translateY(34px);
  transition:
    opacity 0.8s cubic-bezier(0.4, 0, 0.2, 1),
    transform 0.8s cubic-bezier(0.4, 0, 0.2, 1);
}

[data-reveal].revealed {
  opacity: 1;
  transform: translateY(0);
}

@media (max-width: 639px) {
  .brand-logo-surface {
    width: 46px;
    height: 46px;
    border-radius: 14px;
  }

  .hero-petal {
    opacity: 0.5;
  }

  .faq-trigger {
    min-height: 64px;
  }
}

@media (max-width: 420px) {
  .dashboard-badge--top {
    display: none;
  }
}

@media (prefers-reduced-motion: reduce) {
  .landing-page *,
  .landing-page *::before,
  .landing-page *::after {
    scroll-behavior: auto !important;
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }

  .fade-up,
  .fade-up-2,
  .fade-up-3,
  .fade-up-4,
  [data-reveal] {
    opacity: 1 !important;
    transform: none !important;
    animation: none !important;
    transition: none !important;
  }

  .card-hover:hover,
  .card-hover:focus-within,
  .cta-gold:hover,
  .footer-link:hover {
    transform: none;
  }
}
</style>
