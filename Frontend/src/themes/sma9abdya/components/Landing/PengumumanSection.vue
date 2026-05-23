<template>
  <section id="pengumuman" class="bg-sma-abu-terang py-11 md:py-[60px]">
    <div class="container max-w-[1200px] mx-auto px-4 md:px-6">
      <div
        class="pengumuman-grid grid grid-cols-1 gap-6 md:gap-8"
        :class="displaySosmed.length > 0 ? 'md:grid-cols-[2fr_1fr]' : 'md:grid-cols-1'"
      >
        <div class="flex flex-col h-full">
          <div class="mb-7 md:mb-[28px]">
            <span
              class="section-label inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[2px] uppercase text-sma-biru-muda mb-2"
            >
              <i class="ti ti-info-circle text-[14px]"></i> Informasi Penting
            </span>
            <h2
              class="section-title font-poppins text-2xl md:text-[32px] text-sma-teks leading-tight"
            >
              Pengumuman <span class="text-sma-biru">Terbaru</span>
            </h2>
          </div>
          <div
            class="peng-scroll flex flex-col gap-3 max-h-none md:max-h-[520px] overflow-y-visible md:overflow-y-auto pr-0 md:pr-2 custom-scrollbar"
            v-if="displayPengumuman.length > 0"
          >
            <router-link
              v-for="(item, index) in displayPengumuman"
              :key="index"
              class="peng-item bg-white rounded-xl p-[14px_16px] md:p-[18px_20px] flex gap-3 md:gap-4 items-start shadow-[0_2px_10px_rgba(0,0,0,0.05)] no-underline text-inherit transition-all hover:shadow-sma-shadow hover:translate-x-1"
              :to="`/pengumuman/${item.slug}`"
            >
              <!-- Icon: Tabler atau fallback speakerphone -->
              <div
                class="peng-ikon w-[38px] md:w-11 h-[38px] md:h-11 rounded-lg flex items-center justify-center text-lg md:text-xl shrink-0 bg-sma-biru/10"
                :class="item.iconClass"
              >
                <i
                  v-if="item.icon && item.icon.startsWith('ti ')"
                  :class="[item.icon, 'text-sma-biru', 'text-[20px]']"
                ></i>
                <i v-else class="ti ti-speakerphone text-sma-biru text-[20px]"></i>
              </div>
              <div class="peng-isi">
                <h5 class="text-[13px] md:text-sm font-semibold mb-1 text-sma-teks">
                  {{ item.title }}
                </h5>
                <p class="text-[11.5px] md:text-xs text-sma-teks-abu line-clamp-2">
                  {{ stripHtml(item.content || item.desc) }}
                </p>
                <div class="tgl flex items-center gap-1 text-[11px] font-bold mt-1 text-sma-biru-muda">
                  <i class="ti ti-calendar-event text-[12px]"></i>
                  {{ item.date_label || item.date_string || item.date || 'Terbaru' }}
                </div>
              </div>
            </router-link>
          </div>
          <div v-else class="text-center py-8 text-gray-500 text-sm">Belum ada pengumuman.</div>

          <!-- Lihat Semua -->
          <div class="mt-8 flex justify-center md:justify-start">
            <router-link
              to="/pengumuman"
              class="group inline-flex items-center gap-3 px-6 py-3 bg-white border-[2px] border-sma-biru text-sma-biru font-semibold rounded-xl hover:bg-sma-biru hover:text-white transition-all duration-300 shadow-sm hover:shadow-sma-shadow"
            >
              Semua Pengumuman
              <i class="ti ti-arrow-right transition-transform group-hover:translate-x-1"></i>
            </router-link>
          </div>
        </div>

        <!-- Sosial Media -->
        <div
          class="sosmed-panel bg-white rounded-3xl p-6 md:p-8 shadow-sma-shadow h-fit border border-white/50 backdrop-blur-sm"
          v-if="displaySosmed && displaySosmed.length > 0"
        >
          <div class="flex items-center justify-between mb-6">
            <h3 class="font-poppins text-xl font-bold text-sma-biru-tua flex items-center gap-2.5">
              <span class="w-10 h-10 rounded-xl bg-sma-biru/10 flex items-center justify-center">
                <i class="ti ti-brand-instagram text-sma-biru text-2xl"></i>
              </span>
              Ikuti Kami
            </h3>
          </div>

          <div class="flex flex-col gap-4">
            <a
              v-for="(item, index) in displaySosmed"
              :key="index"
              class="sosmed-item group flex items-center gap-4 p-3 rounded-2xl transition-all duration-300 hover:bg-sma-abu-terang no-underline border border-transparent hover:border-sma-biru/10"
              :href="item.url || '#'"
              target="_blank"
            >
              <div
                class="sosmed-ikon w-12 h-12 rounded-2xl flex items-center justify-center text-xl shrink-0 text-white shadow-lg shadow-black/5 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3"
                :class="getSosmedBgClass(item.name)"
              >
                <i v-if="item.icon && item.icon.startsWith('ti ')" :class="[item.icon, 'text-2xl']"></i>
                <span v-else-if="item.name.toLowerCase().includes('instagram')"><i class="ti ti-brand-instagram text-2xl"></i></span>
                <span v-else-if="item.name.toLowerCase().includes('facebook')"><i class="ti ti-brand-facebook text-2xl"></i></span>
                <span v-else-if="item.name.toLowerCase().includes('youtube')"><i class="ti ti-brand-youtube text-2xl"></i></span>
                <span v-else-if="item.name.toLowerCase().includes('twitter')"><i class="ti ti-brand-x text-2xl"></i></span>
                <span v-else-if="item.name.toLowerCase().includes('tiktok')"><i class="ti ti-brand-tiktok text-2xl"></i></span>
                <span v-else>{{ item.icon || '📱' }}</span>
              </div>
              
              <div class="sosmed-info flex-1">
                <div class="flex items-center justify-between">
                  <div class="nama text-[15px] font-bold text-sma-teks group-hover:text-sma-biru transition-colors">
                    {{ item.name }}
                  </div>
                  <i class="ti ti-arrow-up-right text-sma-teks-abu opacity-0 group-hover:opacity-100 transition-all text-sm"></i>
                </div>
                <div class="handle text-[12px] text-sma-teks-abu font-medium">{{ item.handle || '@sman9abdya' }}</div>
                <div class="followers text-[11px] text-sma-biru-muda font-bold mt-0.5" v-if="item.followers">
                  {{ item.followers }} Pengikut
                </div>
              </div>
            </a>
          </div>

          <div class="mt-8 p-4 rounded-2xl bg-gradient-to-br from-sma-biru to-sma-biru-tua text-white relative overflow-hidden">
             <div class="relative z-10">
               <div class="text-[13px] font-bold mb-1 opacity-90">Butuh Bantuan?</div>
               <div class="text-[11px] opacity-75 leading-relaxed">Hubungi admin sekolah melalui kanal sosial media resmi kami.</div>
             </div>
             <i class="ti ti-messages absolute -right-2 -bottom-2 text-6xl opacity-10 rotate-12"></i>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  data: {
    type: Array,
    default: () => [],
  },
  sosmed: {
    type: Array,
    default: () => [],
  },
});

const displaySosmed = computed(() => {
  return props.sosmed && props.sosmed.length > 0 ? props.sosmed : [];
});

const displayPengumuman = computed(() => {
  if (!props.data) return [];
  // Ambil 5 pengumuman terbaru
  return [...props.data].slice(0, 5);
});

const getSosmedBgClass = (name) => {
  const n = name.toLowerCase();
  if (n.includes('facebook')) return 'bg-[#1877F2]';
  if (n.includes('instagram')) return 'bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7]';
  if (n.includes('twitter') || n.includes('x')) return 'bg-[#000000]';
  if (n.includes('youtube')) return 'bg-[#FF0000]';
  if (n.includes('tiktok')) return 'bg-[#000000]';
  if (n.includes('whatsapp')) return 'bg-[#25D366]';
  return 'bg-sma-biru';
};

const stripHtml = (html) => {
  if (!html) return '';
  return html.replace(/<[^>]*>?/gm, '');
};
</script>

<style scoped>
.shadow-sma-shadow {
  box-shadow: 0 4px 24px rgba(26, 122, 191, 0.12);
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
