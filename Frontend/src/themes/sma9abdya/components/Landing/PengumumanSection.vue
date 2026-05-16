<template>
  <section id="pengumuman" class="bg-sma-abu-terang py-11 md:py-[60px]">
    <div class="container max-w-[1200px] mx-auto px-4 md:px-6">
      <div
        class="pengumuman-grid grid grid-cols-1 gap-6 md:gap-8"
        :class="displaySosmed.length > 0 ? 'md:grid-cols-[2fr_1fr]' : 'md:grid-cols-1'"
      >
        <div>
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
            class="peng-scroll flex flex-col gap-3 max-h-none md:max-h-[400px] overflow-y-visible md:overflow-y-auto pr-0 md:pr-2 custom-scrollbar"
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
          <div class="mt-5">
            <router-link
              to="/pengumuman"
              class="inline-flex items-center gap-2 text-[13px] font-semibold text-sma-biru no-underline hover:gap-3 transition-all"
            >
              Lihat semua pengumuman <i class="ti ti-arrow-right text-sm"></i>
            </router-link>
          </div>
        </div>

        <!-- Sosial Media -->
        <div
          class="sosmed-panel bg-white rounded-2xl p-[18px] md:p-6 shadow-sma-shadow h-fit"
          v-if="displaySosmed && displaySosmed.length > 0"
        >
          <h3 class="font-poppins text-lg mb-[18px] text-sma-teks flex items-center gap-2">
            <i class="ti ti-brand-instagram text-sma-biru text-xl"></i> Ikuti Kami
          </h3>
          <a
            v-for="(item, index) in displaySosmed"
            :key="index"
            class="sosmed-item flex items-center gap-3.5 py-3 border-b border-sma-abu last:border-b-0 no-underline text-inherit transition-transform hover:translate-x-1"
            :href="item.url || '#'"
            target="_blank"
          >
            <div
              class="sosmed-ikon w-9 md:w-[42px] h-9 md:h-[42px] rounded-lg flex items-center justify-center text-base md:text-lg shrink-0 text-white"
              :class="item.bgClass || 'bg-sma-biru'"
            >
              <!-- Sosmed icons: render as Tabler if 'ti ' prefix, otherwise text -->
              <i v-if="item.icon && item.icon.startsWith('ti ')" :class="[item.icon, 'text-[18px]']"></i>
              <span v-else>{{ item.icon || '📱' }}</span>
            </div>
            <div class="sosmed-info">
              <div class="nama text-sm font-semibold text-sma-teks">{{ item.name }}</div>
              <div class="handle text-xs text-sma-teks-abu">{{ item.handle }}</div>
              <div class="followers text-[11px] text-sma-biru-muda font-bold" v-if="item.followers">
                {{ item.followers }}
              </div>
            </div>
          </a>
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

const stripHtml = (html) => {
  if (!html) return '';
  // Menghapus tag HTML menggunakan regex sederhana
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
