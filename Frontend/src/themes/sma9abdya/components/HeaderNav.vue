<template>
  <div>
    <!-- NAV OVERLAY -->
    <div
      class="nav-overlay fixed inset-0 bg-black/40 z-[98] backdrop-blur-[2px] transition-opacity duration-300"
      :class="isNavOpen ? 'block opacity-100' : 'hidden opacity-0'"
      :aria-hidden="!isNavOpen"
      @click="closeNav"
    ></div>

    <header
      class="bg-white/95 border-b border-sma-abu sticky top-0 z-[100] shadow-[0_8px_28px_-24px_rgba(13,79,130,0.75)] backdrop-blur-md"
    >
      <div
        class="header-inner max-w-[1200px] mx-auto flex h-[76px] items-center justify-between gap-3 px-4 md:px-6"
      >
        <router-link class="logo flex min-w-0 shrink items-center gap-3 no-underline" to="/">
          <div
            class="logo-icon flex h-12 w-12 min-w-12 items-center justify-center overflow-hidden rounded-xl border border-sma-abu bg-white p-1 text-xl font-bold text-sma-biru-tua shadow-sm"
          >
            <img
              v-if="sekolah?.logo && !logoError"
              :src="`${API_URL}/public/sekolah/logo/${sekolah.logo}`"
              :alt="sekolah.name"
              class="w-full h-full object-contain"
              @error="logoError = true"
            />
            <span v-else>{{ sekolah?.name?.charAt(0) || 'Sss' }}</span>
          </div>
          <div class="logo-text min-w-0">
            <div
              class="nama max-w-[150px] truncate text-[15px] font-bold leading-[1.15] text-sma-biru-tua sm:max-w-[230px] md:max-w-[130px] lg:max-w-[280px] xl:max-w-none"
            >
              {{ sekolah?.name || 'SMAN Selanga' }}
            </div>
            <div
              class="tagline max-w-[150px] truncate text-[10.5px] font-normal tracking-[.02em] text-sma-teks-abu sm:max-w-[230px] md:max-w-[130px] lg:max-w-[280px] xl:max-w-none"
            >
              {{
                sekolah?.tagline ||
                sekolah?.meta?.footer?.tagline ||
                'Unggul · Berkarakter · Berprestasi'
              }}
            </div>
          </div>
        </router-link>

        <!-- DESKTOP NAV -->
        <nav
          id="mainNav"
          ref="navPanel"
          class="fixed right-0 top-0 z-[99] flex h-screen w-[min(300px,82vw)] flex-col overflow-y-auto bg-sma-biru-tua shadow-[-8px_0_40px_rgba(0,0,0,0.3)] transition-all duration-[380ms] ease-[cubic-bezier(0.77,0,0.18,1)] md:static md:h-auto md:w-auto md:shrink-0 md:flex-row md:overflow-visible md:bg-transparent md:shadow-none"
          :class="
            isNavOpen
              ? 'visible translate-x-0'
              : 'invisible translate-x-full pointer-events-none md:visible md:translate-x-0 md:pointer-events-auto'
          "
          aria-label="Navigasi utama"
        >
          <!-- MOBILE HEADER -->
          <div
            class="nav-header-mobile flex md:hidden items-center justify-between p-[24px_20px_20px] bg-black/20 shrink-0"
          >
            <router-link to="/" class="nav-logo flex items-center gap-[12px] no-underline">
              <div
                class="nav-logo-icon w-[44px] h-[44px] rounded-full bg-white flex items-center justify-center p-[2px] overflow-hidden shadow-sm shadow-black/10"
              >
                <img
                  v-if="sekolah?.logo"
                  :src="`${API_URL}/public/sekolah/logo/${sekolah.logo}`"
                  alt="Logo"
                  class="w-full h-full object-contain"
                />
                <span v-else class="text-sma-biru text-[15px] font-bold">{{
                  sekolah?.name ? sekolah.name.charAt(0).toUpperCase() : 'S'
                }}</span>
              </div>
              <div>
                <div class="nav-logo-text text-[13px] font-bold text-white leading-[1.2]">
                  {{ sekolah?.name || 'SMAN Selanga' }}
                </div>
                <div class="nav-logo-sub text-[10px] text-white/55 font-normal">
                  {{
                    sekolah?.tagline ||
                    sekolah?.meta?.footer?.tagline ||
                    'Unggul · Berkarakter · Berprestasi'
                  }}
                </div>
              </div>
            </router-link>
            <button
              class="nav-tutup-btn w-[34px] h-[34px] bg-white/12 border border-white/20 rounded-full text-white text-base flex items-center justify-center hover:bg-white/25 transition-colors"
              ref="mobileCloseButton"
              aria-label="Tutup menu"
              @click="closeNav(true)"
            >
              ✕
            </button>
          </div>

          <div
            v-if="sekolah?.meta?.contact?.address || sekolah?.alamat"
            class="nav-sekolah-info-mobile flex md:hidden p-[14px_20px] bg-white/5 border-b border-white/10 gap-2 text-[11.5px] text-white/60 items-center"
          >
            <span>📍</span>
            <span>{{ sekolah?.meta?.contact?.address || sekolah?.alamat }}</span>
          </div>

          <ul
            class="flex flex-col md:flex-row items-stretch md:items-center gap-0 md:gap-[2px] p-[12px_16px] md:p-0 flex-1 md:flex-none"
          >
            <li>
              <router-link
                to="/"
                class="nav-link"
                :class="{ aktif: isActive('/') }"
                @click="closeNav"
                >Beranda</router-link
              >
            </li>
            <li class="relative group">
              <button
                class="nav-link w-full text-left flex items-center justify-between md:justify-start gap-1"
                :class="{
                  aktif: isActive('/profil') || isActive('/visi-misi') || isActive('/struktur'),
                }"
                aria-haspopup="true"
                :aria-expanded="activeDropdown === 'profil'"
                @click="toggleDropdown('profil')"
              >
                Profil
                <i
                  class="ti ti-chevron-down text-[10px] transition-transform duration-300"
                  :class="{ 'rotate-180': activeDropdown === 'profil' }"
                ></i>
              </button>

              <!-- DROPDOWN MENU -->
              <ul
                class="dropdown-menu md:absolute top-full left-0 bg-white md:bg-white md:shadow-xl md:rounded-2xl md:border md:border-sma-abu md:min-w-[220px] md:py-3 z-[110] transition-all duration-300 origin-top overflow-hidden"
                :inert="activeDropdown !== 'profil'"
                :aria-hidden="activeDropdown !== 'profil'"
                :class="[
                  activeDropdown === 'profil'
                    ? 'max-h-[500px] opacity-100 mt-2'
                    : 'max-h-0 md:max-h-0 opacity-0 pointer-events-none md:scale-95',
                  'md:group-hover:max-h-[500px] md:group-hover:opacity-100 md:group-hover:mt-0 md:group-hover:pointer-events-auto md:group-hover:scale-100',
                ]"
              >
                <li>
                  <router-link to="/profil-sekolah" class="dropdown-link" @click="closeNav">
                    <i class="ti ti-school text-lg"></i> Profil Sekolah
                  </router-link>
                </li>
                <li>
                  <router-link to="/visi-misi-tujuan" class="dropdown-link" @click="closeNav">
                    <i class="ti ti-target-arrow text-lg"></i> Visi, Misi & Tujuan
                  </router-link>
                </li>
                <li>
                  <router-link to="/struktur-organisasi" class="dropdown-link" @click="closeNav">
                    <i class="ti ti-hierarchy-2 text-lg"></i> Struktur Organisasi
                  </router-link>
                </li>
              </ul>
            </li>
            <li>
              <router-link
                to="/berita"
                class="nav-link"
                :class="{ aktif: isActive('/berita') }"
                @click="closeNav"
                >Berita</router-link
              >
            </li>
            <li>
              <router-link
                to="/gallery"
                class="nav-link"
                :class="{ aktif: isActive('/gallery') }"
                @click="closeNav"
                >Gallery</router-link
              >
            </li>
            <li>
              <router-link
                to="/kontak"
                class="nav-link"
                :class="{ aktif: isActive('/kontak') }"
                @click="closeNav"
                >Kontak</router-link
              >
            </li>
            <li>
              <router-link
                to="/login-pegawai"
                class="nav-link"
                :class="{ aktif: isActive('/login-pegawai') }"
                @click="closeNav"
                >Absensi Pegawai</router-link
              >
            </li>
            <li v-if="ppdb?.active">
              <router-link to="/ppdb" class="btn-ppdb mt-1 md:mt-0 text-white" @click="closeNav"
                >🎓 {{ ppdb.name || 'AREA PPDB' }}</router-link
              >
            </li>
          </ul>
          <div
            class="nav-footer-mobile md:hidden p-[16px_20px] text-[11px] text-white/35 text-center border-t border-white/10 shrink-0"
          >
            © {{ new Date().getFullYear() }} {{ sekolah?.name }}
          </div>
        </nav>

        <button
          ref="navTrigger"
          class="hamburger flex md:hidden flex-col justify-center gap-[5px] w-10 h-10 bg-transparent border-none cursor-pointer p-1 rounded-lg hover:bg-sma-abu transition-colors"
          :class="{ buka: isNavOpen }"
          @click="toggleNav"
          :aria-label="isNavOpen ? 'Tutup menu' : 'Buka menu'"
          :aria-expanded="isNavOpen"
          aria-controls="mainNav"
        >
          <span
            class="block h-[2.5px] bg-sma-biru-tua rounded-[2px] transition-all duration-300 origin-center"
            :class="{ 'translate-y-[7.5px] rotate-45': isNavOpen }"
          ></span>
          <span
            class="block h-[2.5px] bg-sma-biru-tua rounded-[2px] transition-all duration-300 origin-center"
            :class="{ 'opacity-0 scale-x-0': isNavOpen }"
          ></span>
          <span
            class="block h-[2.5px] bg-sma-biru-tua rounded-[2px] transition-all duration-300 origin-center"
            :class="{ 'translate-y-[-7.5px] rotate-[-45deg]': isNavOpen }"
          ></span>
        </button>
      </div>
    </header>
  </div>
</template>

<script setup>
import { API_URL } from '@/config/config';
import { nextTick, onMounted, onUnmounted, ref } from 'vue';
import { useRoute } from 'vue-router';

const route = useRoute();
const logoError = ref(false);

const isActive = (path) => {
  if (path === '/') {
    return route.path === '/';
  }
  return route.path.startsWith(path);
};

defineProps({
  sekolah: {
    type: Object,
    default: () => ({}),
  },
  ppdb: {
    type: Object,
    default: null,
  },
});

const isNavOpen = ref(false);
const activeDropdown = ref(null);
const navTrigger = ref(null);
const mobileCloseButton = ref(null);
const navPanel = ref(null);
let previousBodyOverflow = '';
let focusTimer = null;

const toggleDropdown = (name) => {
  activeDropdown.value = activeDropdown.value === name ? null : name;
};

const toggleNav = async () => {
  isNavOpen.value = !isNavOpen.value;
  if (isNavOpen.value) {
    previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    await nextTick();
    window.clearTimeout(focusTimer);
    focusTimer = window.setTimeout(
      () => mobileCloseButton.value?.focus({ preventScroll: true }),
      400,
    );
  } else {
    window.clearTimeout(focusTimer);
    document.body.style.overflow = previousBodyOverflow;
  }
};

const closeNav = (restoreFocus = false) => {
  const wasOpen = isNavOpen.value;
  window.clearTimeout(focusTimer);
  isNavOpen.value = false;
  activeDropdown.value = null;
  if (wasOpen) {
    document.body.style.overflow = previousBodyOverflow;
  }
  if (restoreFocus === true) {
    nextTick(() => navTrigger.value?.focus());
  }
};

const handleResize = () => {
  if (window.innerWidth > 768 && isNavOpen.value) {
    closeNav();
  }
};

const handleKeydown = (event) => {
  if (event.key === 'Tab' && isNavOpen.value && navPanel.value) {
    const focusable = Array.from(
      navPanel.value.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((element) => !element.closest('[inert]') && element.getClientRects().length > 0);
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }
  if (event.key !== 'Escape') return;
  if (activeDropdown.value) {
    activeDropdown.value = null;
    return;
  }
  if (isNavOpen.value) {
    closeNav(true);
  }
};

onMounted(() => {
  window.addEventListener('resize', handleResize);
  document.addEventListener('keydown', handleKeydown);
});

onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
  document.removeEventListener('keydown', handleKeydown);
  window.clearTimeout(focusTimer);
  document.body.style.overflow = previousBodyOverflow;
});
</script>

<style scoped>
.nav-link {
  @apply text-white/85 md:text-sma-teks no-underline text-[14.5px] md:text-[13px] p-[13px_16px] md:p-[8px_12px] rounded-xl md:rounded-lg transition-all flex items-center gap-3 md:gap-0 mb-1 md:mb-0 bg-transparent whitespace-nowrap border-none cursor-pointer w-full text-left;
  font-weight: 600 !important;
}

.dropdown-link {
  @apply flex items-center gap-3 px-6 py-2.5 text-[13.5px] text-white/70 md:text-sma-teks-abu no-underline hover:bg-white/10 md:hover:bg-sma-abu-terang hover:text-white md:hover:text-sma-biru transition-all;
  font-weight: 500;
}

@media (min-width: 769px) {
  .dropdown-link {
    @apply px-5 py-2;
  }
}

.nav-link::before {
  @apply md:hidden block content-[''] w-1.5 h-1.5 rounded-full bg-white/30 shrink-0 transition-all;
}

.nav-link:hover {
  @apply bg-white/10 md:bg-sma-abu-terang text-white md:text-sma-biru pl-5 md:pl-[12px];
}

.nav-link:hover::before {
  @apply bg-sma-aksen;
}

.nav-link.aktif {
  @apply bg-sma-aksen/20 md:bg-sma-abu-terang text-sma-aksen-muda md:text-sma-biru font-bold md:font-medium;
}

.nav-link.aktif::before {
  @apply bg-sma-aksen;
}

.btn-ppdb {
  @apply flex items-center justify-center gap-2 bg-gradient-to-r from-sma-biru to-sma-biru-muda text-white rounded-xl md:rounded-[25px] p-[14px_16px] md:p-[8px_18px] font-bold md:font-semibold text-sm md:text-[13px] shadow-[0_4px_16px_rgba(240,123,26,0.4)] md:shadow-[0_2px_10px_rgba(26,122,191,0.3)] whitespace-normal md:whitespace-nowrap transition-all;
  color: white;
  font-weight: 600 !important;
}

.btn-ppdb:hover {
  @apply -translate-y-[1px] md:bg-sma-biru-tua md:shadow-[0_4px_16px_rgba(26,122,191,0.4)] md:pl-[18px];
}

/* Tablet fixes if needed */
@media (max-width: 768px) {
  .btn-ppdb {
    @apply from-sma-aksen to-sma-aksen-muda text-sma-biru-tua;
  }
}
</style>
