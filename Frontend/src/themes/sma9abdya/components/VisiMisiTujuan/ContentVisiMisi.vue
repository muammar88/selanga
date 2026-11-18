<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  visiMisi: any;
}>();

const normalizeList = (value: unknown) => {
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value === 'string' && value.trim()) {
    return value
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
};

const data = computed(() => ({
  visi: typeof props.visiMisi?.visi === 'string' ? props.visiMisi.visi : '',
  misi: normalizeList(props.visiMisi?.misi),
  tujuan: normalizeList(props.visiMisi?.tujuan),
}));

const hasContent = computed(
  () => Boolean(data.value.visi) || data.value.misi.length > 0 || data.value.tujuan.length > 0,
);
</script>

<template>
  <div class="bg-sma-abu-terang min-h-screen">
    <!-- ── HERO ── -->
    <section
      class="theme-hero relative overflow-hidden py-14 md:py-24"
      style="background: linear-gradient(135deg, #0d4f82 0%, #1a7abf 60%, #3aaee0 100%)"
    >
      <div
        class="absolute inset-0 opacity-[0.05]"
        style="
          background-image: radial-gradient(#fff 1.5px, transparent 1.5px);
          background-size: 32px 32px;
        "
      ></div>

      <div class="max-w-[1200px] mx-auto px-4 md:px-6 relative z-10 text-center">
        <div class="flex items-center justify-center gap-2 text-white/60 text-[13px] mb-6">
          <router-link to="/" class="hover:text-white transition-colors no-underline"
            >Beranda</router-link
          >
          <i class="ti ti-chevron-right text-[10px]"></i>
          <span class="text-white font-medium">Visi, Misi & Tujuan</span>
        </div>

        <h1
          class="font-black text-white mb-5 tracking-tight"
          style="font-size: clamp(32px, 6vw, 52px); line-height: 1.1"
        >
          Visi, Misi & <span style="color: #f5a94a">Tujuan</span>
        </h1>
        <p class="text-white/80 text-[16px] md:text-[18px] leading-relaxed mb-0 max-w-2xl mx-auto">
          Landasan filosofis dan komitmen kami dalam mewujudkan pendidikan berkualitas bagi generasi
          masa depan.
        </p>
      </div>
    </section>

    <!-- ── CONTENT ── -->
    <div class="max-w-[1100px] mx-auto px-4 md:px-6 py-16 md:py-24 flex flex-col gap-12 md:gap-20">
      <div v-if="!hasContent" class="theme-empty bg-white">
        <i class="ti ti-target-off mb-3 text-4xl text-sma-teks-abu" aria-hidden="true"></i>
        <h2 class="text-lg font-bold">Visi, misi, dan tujuan belum tersedia</h2>
        <p class="text-sm text-sma-teks-abu">
          Informasi ini akan tampil setelah diisi oleh sekolah.
        </p>
      </div>

      <!-- VISI -->
      <section v-if="data.visi" class="visi-section relative">
        <div
          class="absolute -left-10 top-0 text-[120px] font-black text-sma-biru/5 select-none leading-none"
        >
          VISI
        </div>
        <div
          class="relative z-10 bg-white rounded-[40px] p-8 md:p-14 shadow-[0_20px_50px_rgba(13,79,130,0.08)] border-b-4 border-sma-biru"
        >
          <div
            class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-sma-biru/10 text-sma-biru text-xs font-bold uppercase tracking-wider mb-6"
          >
            <i class="ti ti-target-arrow text-lg"></i> Visi Sekolah
          </div>
          <h2 class="text-2xl md:text-3xl font-black text-sma-teks mb-6 leading-tight italic">
            "{{ data.visi }}"
          </h2>
          <div class="h-1.5 w-24 bg-sma-aksen rounded-full"></div>
        </div>
      </section>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
        <!-- MISI -->
        <section v-if="data.misi.length" class="misi-section">
          <div class="flex items-center gap-3 mb-8">
            <div
              class="w-12 h-12 rounded-2xl bg-sma-biru flex items-center justify-center text-white shadow-lg shadow-sma-biru/20"
            >
              <i class="ti ti-list-check text-2xl"></i>
            </div>
            <h3 class="text-2xl font-black text-sma-teks">Misi Sekolah</h3>
          </div>
          <div class="flex flex-col gap-4">
            <div
              v-for="(item, index) in data.misi"
              :key="index"
              class="bg-white p-5 rounded-2xl shadow-sm border border-sma-abu flex gap-4 group hover:border-sma-biru/30 transition-colors"
            >
              <div
                class="w-8 h-8 rounded-full bg-sma-abu-terang flex items-center justify-center text-sma-biru font-bold text-sm shrink-0 group-hover:bg-sma-biru group-hover:text-white transition-all"
              >
                {{ index + 1 }}
              </div>
              <p class="text-[14.5px] text-sma-teks-abu leading-relaxed mb-0">
                {{ item }}
              </p>
            </div>
          </div>
        </section>

        <!-- TUJUAN -->
        <section v-if="data.tujuan.length" class="tujuan-section">
          <div class="flex items-center gap-3 mb-8">
            <div
              class="w-12 h-12 rounded-2xl bg-sma-aksen flex items-center justify-center text-sma-biru-tua shadow-lg shadow-sma-aksen/20"
            >
              <i class="ti ti-flag text-2xl"></i>
            </div>
            <h3 class="text-2xl font-black text-sma-teks">Tujuan Sekolah</h3>
          </div>
          <div class="flex flex-col gap-4">
            <div
              v-for="(item, index) in data.tujuan"
              :key="index"
              class="bg-white p-5 rounded-2xl shadow-sm border border-sma-abu flex gap-4 group hover:border-sma-aksen/30 transition-colors"
            >
              <div
                class="w-2.5 h-2.5 rounded-full bg-sma-aksen mt-2 shrink-0 group-hover:scale-125 transition-transform"
              ></div>
              <p class="text-[14.5px] text-sma-teks-abu leading-relaxed mb-0">
                {{ item }}
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
.shadow-card {
  box-shadow: 0 4px 20px rgba(13, 79, 130, 0.05);
}
</style>
