<script setup lang="ts">
import superadminDashboard from '@/assets/images/modules/administrator/superadmin_dashboard.png';
import { onMounted, onUnmounted, ref } from 'vue';

const isScrolled = ref(false);
const isMobileMenuOpen = ref(false);
const activeFaq = ref<number | null>(null);
const statsVisible = ref(false);

const handleScroll = () => {
  isScrolled.value = window.scrollY > 50;
  if (window.scrollY > 200) statsVisible.value = true;
};

const toggleMenu = () => {
  isMobileMenuOpen.value = !isMobileMenuOpen.value;
};

const toggleFaq = (i: number) => {
  activeFaq.value = activeFaq.value === i ? null : i;
};

onMounted(() => {
  window.addEventListener('scroll', handleScroll);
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
</script>

<template>
  <div class="bg-white text-gray-800 font-body transition-all duration-500 overflow-x-hidden">
    <!-- NAVBAR -->
    <nav
      id="navbar"
      class="fixed top-0 w-full z-50 transition-all duration-300 py-4 px-6 lg:px-16"
      :class="{ 'nav-scrolled !py-3': isScrolled }"
    >
      <div class="max-w-7xl mx-auto flex items-center justify-between">
        <!-- Logo -->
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
              :class="isScrolled ? 'text-blue-500' : 'text-blue-200'"
            >
              Administrator
            </span>
          </div>
        </router-link>

        <!-- Desktop Menu -->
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
            href="#harga"
            class="nav-link text-sm font-bold transition-colors"
            :class="
              isScrolled ? 'text-gray-500 hover:text-[#0f2155]' : 'text-white/80 hover:text-white'
            "
            >Harga</a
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
          href="#harga"
          class="block py-3 text-[#0f2155] font-bold text-sm border-b border-gray-100"
          @click="toggleMenu"
          >Harga</a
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
          to="/login-admin"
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
                to="/login-admin"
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
            <div class="grid grid-cols-4 gap-6 mt-14 pt-10 border-t border-white/15 fade-up-4">
              <div v-for="s in stats" :key="s.label">
                <div class="font-display text-2xl text-white font-black">{{ s.value }}</div>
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
    <section class="py-12 px-6 lg:px-16 bg-white">
      <div class="max-w-7xl mx-auto text-center">
        <p class="text-gray-400 text-xs font-black uppercase tracking-[0.3em] mb-10">
          Dipercaya oleh lembaga pendidikan terkemuka
        </p>
        <div class="flex flex-wrap justify-center items-center gap-8 lg:gap-16 opacity-30">
          <span class="font-display font-black text-lg text-gray-400">SMKN 1 Karang Baru</span>
          <span class="font-display font-black text-lg text-gray-400">SMAN 2 Langsa</span>
          <span class="font-display font-black text-lg text-gray-400">SMKN 3 Aceh</span>
          <span class="font-display font-black text-lg text-gray-400">SMA Budi Luhur</span>
          <span class="font-display font-black text-lg text-gray-400">MAN 1 Meulaboh</span>
        </div>
      </div>
    </section>

    <!-- FITUR / KEUNGGULAN -->
    <section id="fitur" class="py-28 px-6 lg:px-16 bg-blue-50/40">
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
    <section class="py-28 px-6 lg:px-16 bg-white overflow-hidden">
      <div class="max-w-7xl mx-auto grid lg:grid-cols-2 gap-24 items-center">
        <!-- Cards Visual -->
        <div class="relative">
          <div class="grid grid-cols-2 gap-6">
            <!-- <div
              class="aspect-square bg-gradient-to-br from-blue-50 to-blue-100 rounded-[2.5rem] p-8 flex flex-col justify-between card-hover border border-blue-100"
            >
              <div
                class="w-12 h-12 bg-white rounded-2xl shadow-md flex items-center justify-center text-blue-700 font-black text-sm"
              >
                SA
              </div>
              <div>
                <div class="text-[10px] text-blue-400 font-black uppercase tracking-widest mb-1">
                  Level 1
                </div>
                <h4 class="font-black text-[#0f2155] text-xl">Superadmin</h4>
                <p class="text-gray-400 text-xs font-bold mt-1">Panel Utama Pusat</p>
              </div>
            </div> -->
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
                  Level 2
                </div>
                <h4 class="font-black text-white text-xl">Admin Sekolah</h4>
                <p class="text-blue-300/60 text-xs font-bold mt-1">Panel Sekolah Cabang</p>
              </div>
            </div>
            <div
              class="aspect-square bg-white rounded-[2.5rem] p-8 flex flex-col justify-between card-hover border border-gray-100 shadow-sm -mt-6"
            >
              <div
                class="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center text-blue-600 font-black text-sm"
              >
                G
              </div>
              <div>
                <div class="text-[10px] text-blue-400 font-black uppercase tracking-widest mb-1">
                  Level 3
                </div>
                <h4 class="font-black text-[#0f2155] text-xl">Guru</h4>
                <p class="text-gray-400 text-xs font-bold mt-1">Catat Absensi Kelas</p>
              </div>
            </div>
            <!-- <div
              class="aspect-square bg-gradient-to-br from-blue-600 to-blue-500 rounded-[2.5rem] p-8 -mt-6 flex flex-col justify-between card-hover shadow-xl shadow-blue-300"
            >
              <div
                class="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center text-white font-black text-sm"
              >
                S
              </div>
              <div>
                <div class="text-[10px] text-blue-200 font-black uppercase tracking-widest mb-1">
                  Level 4
                </div>
                <h4 class="font-black text-white text-xl">Siswa</h4>
                <p class="text-blue-200/70 text-xs font-bold mt-1">Lihat Rekap Absensi</p>
              </div>
            </div> -->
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
            Dari Superadmin di pusat hingga siswa di kelas — setiap pengguna memiliki ruang akses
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
                <h5 class="text-lg font-black text-[#0f2155] mb-1">Panel Utama (Pusat)</h5>
                <p class="text-gray-500 font-medium leading-relaxed text-sm">
                  Dikelola Superadmin untuk infrastruktur, registrasi sekolah baru, dan audit sistem
                  global.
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
                <h5 class="text-lg font-black text-[#0f2155] mb-1">Panel Sekolah (Cabang)</h5>
                <p class="text-gray-500 font-medium leading-relaxed text-sm">
                  Admin Sekolah, Guru, dan Siswa beroperasi mandiri di panel sekolah masing-masing.
                </p>
              </div>
            </div>
          </div>
          <!-- <router-link
            to="/login-admin"
            class="mt-10 inline-flex items-center gap-3 text-blue-600 font-black text-lg hover:gap-5 transition-all group"
          >
            Eksplorasi Panel Sekarang
            <svg
              class="w-6 h-6 group-hover:translate-x-1 transition-transform"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2.5"
                d="M17 8l4 4m0 0l-4 4m4-4H3"
              />
            </svg>
          </router-link> -->
        </div>
      </div>
    </section>

    <!-- PRICING -->
    <section id="harga" class="py-28 px-6 lg:px-16 bg-[#0f2155] relative overflow-hidden">
      <div
        class="absolute -top-40 -right-40 w-[600px] h-[600px] bg-blue-600/20 rounded-full blur-[100px]"
      ></div>
      <div class="absolute bottom-0 left-0 w-80 h-80 bg-blue-900/50 rounded-full blur-[80px]"></div>

      <div class="max-w-7xl mx-auto relative z-10">
        <div class="text-center mb-20">
          <div
            class="inline-block bg-blue-500/20 border border-blue-400/20 text-blue-200 text-xs font-black px-5 py-2 rounded-full mb-5 uppercase tracking-widest"
          >
            Investasi Pendidikan
          </div>
          <h2 class="font-display text-4xl lg:text-6xl text-white mb-6 font-black">
            Paket yang <span class="text-blue-300">Sesuai</span>
          </h2>
          <p class="text-blue-100/60 text-lg max-w-2xl mx-auto font-medium">
            Solusi skalabel yang tumbuh bersama kebutuhan Anda. Dari sekolah tunggal hingga jaringan
            pendidikan nasional.
          </p>
        </div>

        <div class="grid lg:grid-cols-3 gap-8 items-end">
          <!-- Starter -->
          <div
            class="bg-white/5 border border-white/10 backdrop-blur-sm p-10 rounded-[2.5rem] card-hover"
          >
            <h3 class="text-xl font-black text-white mb-2">Starter</h3>
            <p class="text-blue-200/50 text-sm font-bold mb-8 italic">Untuk sekolah mandiri</p>
            <div class="mb-10">
              <span class="text-4xl font-black text-white">Rp 499k</span>
              <span class="text-blue-300/60 font-bold"> / sekolah</span>
            </div>
            <ul class="space-y-4 mb-10">
              <li
                v-for="item in [
                  '1 Domain Sekolah',
                  'Maks. 500 Siswa',
                  'Laporan Absensi Standar',
                  'Support via Email',
                ]"
                :key="item"
                class="flex items-center gap-3 text-blue-100/80 font-medium"
              >
                <div
                  class="w-5 h-5 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0"
                >
                  <svg
                    class="w-3 h-3 text-blue-300"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="3"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                {{ item }}
              </li>
            </ul>
            <router-link
              to="/login-admin"
              class="block text-center py-4 rounded-2xl border-2 border-white/20 text-white font-black hover:bg-white hover:text-blue-700 transition-all"
            >
              Pilih Paket
            </router-link>
          </div>

          <!-- Growth (Most Popular) -->
          <div
            class="bg-white p-10 rounded-[3rem] shadow-[0_40px_80px_-16px_rgba(0,0,0,0.5)] relative"
          >
            <div
              class="absolute -top-5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-blue-600 to-blue-500 text-white text-[10px] font-black uppercase tracking-widest px-7 py-2.5 rounded-full shadow-lg shadow-blue-500/30"
            >
              ⭐ Paling Populer
            </div>
            <h3 class="text-2xl font-black text-[#0f2155] mb-2">Growth</h3>
            <p class="text-gray-400 text-sm font-bold mb-8 italic">
              Untuk jaringan sekolah wilayah
            </p>
            <div class="mb-10">
              <span class="text-5xl font-black text-[#0f2155]">Rp 1.9jt</span>
              <span class="text-gray-400 font-bold"> / thn</span>
            </div>
            <ul class="space-y-4 mb-10">
              <li
                v-for="item in [
                  'Up to 10 Domain Sekolah',
                  'Siswa Unlimited',
                  'Dashboard Superadmin',
                  'Custom Branding',
                  'Dukungan Prioritas',
                ]"
                :key="item"
                class="flex items-center gap-3 text-gray-700 font-medium"
              >
                <div
                  class="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0"
                >
                  <svg
                    class="w-3 h-3 text-blue-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="3"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                {{ item }}
              </li>
            </ul>
            <router-link
              to="/login-admin"
              class="block text-center py-5 rounded-2xl bg-gradient-to-r from-blue-700 to-blue-600 text-white font-black shadow-xl shadow-blue-300/30 hover:-translate-y-1 transition-all"
            >
              Mulai Sekarang →
            </router-link>
          </div>

          <!-- Custom/Enterprise -->
          <div
            class="bg-white/5 border border-white/10 backdrop-blur-sm p-10 rounded-[2.5rem] card-hover"
          >
            <h3 class="text-xl font-black text-white mb-2">Enterprise</h3>
            <p class="text-blue-200/50 text-sm font-bold mb-8 italic">
              Solusi skala besar & kustom
            </p>
            <div class="mb-10">
              <span class="text-3xl font-black text-white leading-tight">Hubungi Tim Kami</span>
            </div>
            <ul class="space-y-4 mb-10">
              <li
                v-for="item in [
                  'Domain Sekolah Unlimited',
                  'Server On-Premise',
                  'Integrasi API Kustom',
                  'SLA Guarantee',
                  'Support 24/7 Dedicated',
                ]"
                :key="item"
                class="flex items-center gap-3 text-blue-100/80 font-medium"
              >
                <div
                  class="w-5 h-5 rounded-full bg-blue-500/20 flex items-center justify-center flex-shrink-0"
                >
                  <svg
                    class="w-3 h-3 text-blue-300"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="3"
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                </div>
                {{ item }}
              </li>
            </ul>
            <a
              href="#faq"
              class="block text-center py-4 rounded-2xl border-2 border-white/20 text-white font-black hover:bg-white hover:text-blue-700 transition-all"
            >
              Hubungi Sales
            </a>
          </div>
        </div>
      </div>
    </section>

    <!-- TENTANG -->
    <section id="tentang" class="py-28 px-6 lg:px-16 bg-white overflow-hidden">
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
                    { name: 'Database: MySQL', pct: 100 },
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
    <section id="faq" class="py-28 px-6 lg:px-16 bg-gray-50">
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
              <div
                class="w-8 h-8 rounded-xl bg-blue-50 group-hover:bg-blue-600 flex items-center justify-center flex-shrink-0 transition-all"
                :class="activeFaq === i ? 'bg-blue-600 rotate-45' : ''"
              >
                <svg
                  class="w-5 h-5 transition-colors"
                  :class="activeFaq === i ? 'text-white' : 'text-blue-600'"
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
            </button>
            <div v-if="activeFaq === i" class="px-8 pb-8">
              <p class="text-gray-500 font-medium leading-relaxed">{{ faq.a }}</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- CTA SECTION -->
    <section class="py-28 px-6 lg:px-16 bg-white overflow-hidden">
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
                to="/login-admin"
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
                  href="#harga"
                  class="hover:text-white transition-all inline-block hover:translate-x-1"
                  >Harga Paket</a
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
            <h4 class="font-black text-sm uppercase tracking-widest mb-8 text-blue-200/40">
              Produk
            </h4>
            <ul class="space-y-4 text-blue-100 font-bold text-sm">
              <li><a href="#" class="hover:text-white transition-all">Panel Superadmin</a></li>
              <li><a href="#" class="hover:text-white transition-all">Panel Sekolah</a></li>
              <li><a href="#" class="hover:text-white transition-all">Dashboard Guru</a></li>
              <li><a href="#" class="hover:text-white transition-all">Portal Siswa</a></li>
            </ul>
          </div>
          <div>
            <h4 class="font-black text-sm uppercase tracking-widest mb-8 text-blue-200/40">
              Dukungan
            </h4>
            <ul class="space-y-4 text-blue-100 font-bold text-sm">
              <li><a href="#" class="hover:text-white transition-all">Dokumentasi API</a></li>
              <li><a href="#" class="hover:text-white transition-all">Pusat Bantuan</a></li>
              <li><a href="#" class="hover:text-white transition-all">Syarat & Ketentuan</a></li>
              <li><a href="#" class="hover:text-white transition-all">Kebijakan Privasi</a></li>
            </ul>
          </div>
        </div>

        <div
          class="pt-10 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-6 text-[11px] font-black text-blue-200/20 uppercase tracking-[0.2em]"
        >
          <p>© 2026 selanga App. All Rights Reserved.</p>
          <p>Made with ❤ for Education in Indonesia</p>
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
</style>
