<template>
  <footer class="bg-[#050d1f] text-white/75">
    <!-- Aksen warna atas -->
    <div
      class="footer-strip h-1 bg-gradient-to-r from-sma-biru via-sma-biru-muda via-sma-aksen to-sma-aksen-muda"
    ></div>

    <div
      class="footer-main max-w-[1200px] mx-auto p-[32px_16px_24px] md:p-[36px_16px_28px] lg:p-[48px_28px_36px] xl:p-[60px_32px_48px] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8 lg:gap-12 items-start"
    >
      <!-- Kolom 1: Brand & Kontak -->
      <div
        class="footer-brand col-span-1 md:col-span-2 lg:col-span-1 grid grid-cols-1 md:grid-cols-2 lg:block gap-6 md:gap-10 lg:gap-0 items-start lg:items-stretch"
      >
        <div class="lg:mb-0">
          <div class="logo flex items-center gap-[14px]">
            <div
              class="logo-icon p-1 w-[52px] h-[52px] min-w-[52px] rounded-full flex items-center justify-center text-white text-xl font-bold font-poppins shrink-0 overflow-hidden"
            >
              <img
                v-if="sekolah?.logo && !logoError"
                :src="`${apiUrl}/public/sekolah/logo/${sekolah.logo}`"
                :alt="sekolahName"
                class="w-full h-full object-contain"
                @error="logoError = true"
              />
              <span v-else>{{ sekolahInitial }}</span>
            </div>
            <div class="logo-text">
              <div
                class="nama text-white font-poppins text-[17px] font-bold leading-[1.1] whitespace-nowrap"
              >
                {{ sekolahName }}
              </div>
              <div
                class="tagline text-[11px] text-white/50 font-normal tracking-[.3px] whitespace-nowrap"
              >
                {{ sekolah?.tagline || sekolah?.meta?.footer?.tagline || 'Unggul · Berkarakter · Berprestasi' }}
              </div>
            </div>
          </div>
          <p class="desc text-[12.5px] md:text-[13px] leading-[1.75] mt-3.5 text-white/55">
            {{ sekolah?.description || sekolahDesc }}
          </p>
        </div>
        <div class="kontak lg:mt-5 mt-0">
          <div
            v-for="(kontak, index) in computedKontak"
            :key="index"
            class="flex gap-2.5 items-start mb-[9px] text-[12px] md:text-[12.5px] text-white/55"
          >
            <span class="ikon shrink-0 mt-px text-[13px]">
              <IconMapPin
                v-if="kontak.type === 'address'"
                :stroke="2"
                class="w-4 h-4"
              />

              <IconPhone
                v-else-if="kontak.type === 'phone'"
                :stroke="2"
                class="w-4 h-4"
              />

              <IconMail
                v-else-if="kontak.type === 'email'"
                :stroke="2"
                class="w-4 h-4"
              />

              <IconClock
                v-else-if="kontak.type === 'hours'"
                :stroke="2"
                class="w-4 h-4"
              />
            </span>

            <span>{{ kontak.text }}</span>
          </div>
        </div>
      </div>

      <!-- Kolom 2: Menu Utama -->
      <div class="footer-col pb-2 md:pb-0 border-b border-white/6 md:border-b-0 last:border-b-0">
        <h5
          class="text-white text-[13px] md:text-[13.5px] font-bold mb-3 md:mb-4 pb-2.5 border-b border-white/10 tracking-[.3px]"
        >
          Menu Utama
        </h5>
        <ul class="m-0 p-0 list-none">
          <li v-for="link in menuUtama" :key="link" class="mb-[9px]">
            <a href="#" class="footer-link">{{ link }}</a>
          </li>
        </ul>
      </div>

      <!-- Kolom 3: Akademik -->
      <div class="footer-col pb-2 md:pb-0 border-b border-white/6 md:border-b-0 last:border-b-0">
        <h5
          class="text-white text-[13px] md:text-[13.5px] font-bold mb-3 md:mb-4 pb-2.5 border-b border-white/10 tracking-[.3px]"
        >
          Akademik
        </h5>
        <ul class="m-0 p-0 list-none">
          <li v-for="link in akademik" :key="link" class="mb-[9px]">
            <a href="#" class="footer-link">{{ link }}</a>
          </li>
          <!-- Ekskul Link -->
          <li
            v-if="sekolah?.meta?.ekstrakurikuler?.length > 0"
            class="mb-[9px] dropdown-container group relative"
          >
            <span class="footer-link cursor-pointer">Ekstrakurikuler ▾</span>
            <ul
              class="hidden group-hover:block absolute left-full top-0 bg-[#0a1733] p-2 rounded-lg z-20 min-w-[150px] shadow-xl border border-white/10"
            >
              <li
                v-for="e in sekolah.meta.ekstrakurikuler"
                :key="e.name"
                class="p-1.5 text-[11px] text-white/70 hover:text-white transition-colors border-b border-white/5 last:border-none"
              >
                {{ e.icon || '🏀' }} {{ e.name }}
              </li>
            </ul>
          </li>
        </ul>
      </div>

      <!-- Kolom 4: Informasi -->
      <div class="footer-col pb-2 md:pb-0 border-b border-white/6 md:border-b-0 last:border-b-0">
        <h5
          class="text-white text-[13px] md:text-[13.5px] font-bold mb-3 md:mb-4 pb-2.5 border-b border-white/10 tracking-[.3px]"
        >
          Informasi
        </h5>
        <ul class="m-0 p-0 list-none">
          <li v-for="link in informasi" :key="link.text" class="mb-[9px]">
            <a :href="link.url" class="footer-link">{{ link.text }}</a>
          </li>
        </ul>
      </div>
    </div>

    <!-- Bottom bar -->
    <div
      class="footer-bottom border-t border-white/7 p-4 md:p-[18px_32px] flex flex-col md:flex-row items-center justify-between gap-2 md:gap-3 text-[11px] md:text-xs text-white/35 flex-wrap"
    >
      <span
        >&copy; {{ new Date().getFullYear() }} {{ sekolahName }} —
        {{ sekolah?.meta?.footer?.copyright || 'Hak Cipta Dilindungi' }}</span
      >
      <div class="footer-bottom-links flex items-center gap-3 md:gap-4 flex-wrap justify-center">
        <a href="#" class="text-white/40 no-underline transition-colors hover:text-white/70"
          >Kebijakan Privasi</a
        >
        <span class="footer-bottom-sep w-px h-3 bg-white/15 inline-block"></span>
        <a href="#" class="text-white/40 no-underline transition-colors hover:text-white/70"
          >Sitemap</a
        >
        <span class="footer-bottom-sep w-px h-3 bg-white/15 inline-block"></span>
        <a
          href="https://selanga.com"
          class="text-white/40 no-underline transition-colors hover:text-white/70"
          >Selanga.com</a
        >
      </div>
    </div>
  </footer>
</template>

<script setup>
import { computed, ref } from 'vue';
import { IconPhone, IconMapPin, IconMail, IconClock } from '@tabler/icons-vue';
{/* <IconSpeakerphone stroke="2" class="w-6 h-5" /> */}

const apiUrl = import.meta.env.VITE_API_URL;
const logoError = ref(false);

const props = defineProps({
  sekolah: {
    type: Object,
    default: null,
  },
  sosmed: {
    type: Array,
    default: () => [],
  },
});


const computedKontak = computed(() => {
  const items = [];

  if (!props.sekolah) return items;

  // Address
  const metaAddress =
    props.sekolah?.meta?.contact?.address;

  const dbAddress = props.sekolah?.alamat;

  const kabKota = props.sekolah?.kabupaten_kota;

  const finalAddress =
    metaAddress ||
    (dbAddress
      ? `${dbAddress}${kabKota ? ', ' + kabKota : ''}`
      : null);

  if (finalAddress) {
    items.push({
      type: 'address',
      text: finalAddress,
    });
  }

  // Phone
  const phone =
    props.sekolah?.meta?.contact?.phone;

  if (phone) {
    items.push({
      type: 'phone',
      text: phone,
    });
  }

  // Email
  const email =
    props.sekolah?.meta?.contact?.email;

  if (email) {
    items.push({
      type: 'email',
      text: email,
    });
  }

  // Hours
  const hours =
    props.sekolah?.meta?.contact?.hours;

  if (hours) {
    items.push({
      type: 'hours',
      text: hours,
    });
  }

  return items;
});

// const computedKontak = computed(() => {
//   const items = [];
//   if (!props.sekolah) return items;

//   // Alamat
//   const metaAddress = props.sekolah?.meta?.contact?.address;
//   const dbAddress = props.sekolah?.alamat;
//   const kabKota = props.sekolah?.kabupaten_kota;
//   const finalAddress =
//     metaAddress || (dbAddress ? `${dbAddress}${kabKota ? ', ' + kabKota : ''}` : null);

//   if (finalAddress) {
//     items.push({ icon: '📍', text: finalAddress });
//   }

//   // Phone
//   const phone = props.sekolah?.meta?.contact?.phone;
//   if (phone) {
//     items.push({ icon: '📞', text: phone });
//   }

//   // Email
//   const email = props.sekolah?.meta?.contact?.email;
//   if (email) {
//     items.push({ icon: '✉', text: email });
//   }

//   // Operational Hours
//   const hours = props.sekolah?.meta?.contact?.hours;
//   if (hours) {
//     items.push({ icon: '⏰', text: hours });
//   }

//   return items;
// });

const sekolahName = computed(() => props.sekolah?.name || 'SMAN 1 Selanga');
const sekolahDesc = computed(
  () =>
    props.sekolah?.description ||
    'Lembaga pendidikan menengah unggulan yang berkomitmen menghasilkan lulusan berakhlak mulia.',
);
const sekolahInitial = computed(() =>
  props.sekolah?.name ? props.sekolah.name.charAt(0).toUpperCase() : 'S',
);

const menuUtama = [
  'Beranda',
  'Profil Sekolah',
  'Visi & Misi',
  'Struktur Organisasi',
  'Tenaga Pendidik',
  'Fasilitas',
];
const akademik = [
  'Program Pelajaran',
  'Jadwal Pelajaran',
  'Kalender Akademik',
  'E-Learning',
  'Perpustakaan',
  'Ekstrakurikuler',
];
const informasi = [
  { text: 'PPDB 2025/2026', url: '#' },
  { text: 'Berita & Artikel', url: '#berita' },
  { text: 'Galeri Foto', url: '#gallery' },
  { text: 'Agenda Sekolah', url: '#agenda' },
  { text: 'Prestasi', url: '#prestasi' },
  { text: 'Kontak Kami', url: '#' },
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
