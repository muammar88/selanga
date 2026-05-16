<template>
  <div>
    <!-- NAV OVERLAY -->
    <div
      class="nav-overlay fixed inset-0 bg-black/40 z-[98] backdrop-blur-[2px] transition-opacity duration-300"
      :class="isNavOpen ? 'block opacity-100' : 'hidden opacity-0'"
      @click="closeNav"
    ></div>

    <header
      class="bg-white border-b-[3px] border-sma-abu sticky top-0 z-[100] shadow-[0_2px_16px_rgba(0,0,0,0.07)]"
    >
      <div
        class="header-inner max-w-[1200px] mx-auto px-6 flex items-center justify-between gap-4 h-20"
      >
        <router-link class="logo flex items-center gap-[14px] no-underline shrink-0 min-w-0" to="/">
          <div
            class="logo-icon p-1 w-[52px] h-[52px] min-w-[52px] rounded-full flex items-center justify-center text-white text-xl font-bold font-poppins shrink-0 overflow-hidden"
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
              class="nama font-poppins text-[17px] font-bold text-sma-biru-tua leading-[1.1] whitespace-nowrap"
            >
              {{ sekolah?.name || 'SMAN Selanga' }}
            </div>
            <div
              class="tagline text-[11px] text-sma-teks-abu font-normal tracking-[.3px] whitespace-nowrap"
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
          class="fixed top-0 z-[99] h-screen bg-sma-biru-tua w-[min(300px,82vw)] shadow-[-8px_0_40px_rgba(0,0,0,0.3)] transition-all duration-[380ms] ease-[cubic-bezier(0.77,0,0.18,1)] overflow-y-auto flex flex-col md:static md:w-auto md:h-auto md:bg-transparent md:shadow-none md:overflow-visible md:flex md:flex-row md:shrink-0"
          :class="isNavOpen ? 'right-0' : '-right-full'"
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
              @click="closeNav"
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
              <router-link to="/" class="nav-link" :class="{ aktif: isActive('/') }" @click="closeNav"
                >Beranda</router-link
              >
            </li>
            <li class="relative group">
              <button 
                class="nav-link w-full text-left flex items-center justify-between md:justify-start gap-1"
                :class="{ aktif: isActive('/profil') || isActive('/visi-misi') || isActive('/struktur') }"
                @click="toggleDropdown('profil')"
              >
                Profil <i class="ti ti-chevron-down text-[10px] transition-transform duration-300" :class="{ 'rotate-180': activeDropdown === 'profil' }"></i>
              </button>
              
              <!-- DROPDOWN MENU -->
              <ul 
                class="dropdown-menu md:absolute top-full left-0 bg-white md:bg-white md:shadow-xl md:rounded-2xl md:border md:border-sma-abu md:min-w-[220px] md:py-3 z-[110] transition-all duration-300 origin-top overflow-hidden"
                :class="[
                  activeDropdown === 'profil' ? 'max-h-[500px] opacity-100 mt-2' : 'max-h-0 md:max-h-0 opacity-0 pointer-events-none md:scale-95',
                  'md:group-hover:max-h-[500px] md:group-hover:opacity-100 md:group-hover:mt-0 md:group-hover:pointer-events-auto md:group-hover:scale-100'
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
                to="/prestasi"
                class="nav-link"
                :class="{ aktif: isActive('/prestasi') }"
                @click="closeNav"
                >Prestasi</router-link
              >
            </li>
            <li>
              <router-link
                to="/ekstrakurikuler"
                class="nav-link"
                :class="{ aktif: isActive('/ekstrakurikuler') }"
                @click="closeNav"
                >Ekstrakurikuler</router-link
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
          class="hamburger flex md:hidden flex-col justify-center gap-[5px] w-10 h-10 bg-transparent border-none cursor-pointer p-1 rounded-lg hover:bg-sma-abu transition-colors"
          :class="{ buka: isNavOpen }"
          @click="toggleNav"
          aria-label="Buka menu"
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
import { onMounted, onUnmounted, ref } from 'vue';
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

const toggleDropdown = (name) => {
  if (window.innerWidth <= 768) {
    activeDropdown.value = activeDropdown.value === name ? null : name;
  }
};

const toggleNav = () => {
  isNavOpen.value = !isNavOpen.value;
  if (isNavOpen.value) {
    document.body.style.overflow = 'hidden';
  } else {
    document.body.style.overflow = '';
  }
};

const closeNav = () => {
  isNavOpen.value = false;
  activeDropdown.value = null;
  document.body.style.overflow = '';
};

const handleResize = () => {
  if (window.innerWidth > 768 && isNavOpen.value) {
    closeNav();
  }
};

onMounted(() => {
  window.addEventListener('resize', handleResize);
});

onUnmounted(() => {
  window.removeEventListener('resize', handleResize);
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
  color:white;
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
