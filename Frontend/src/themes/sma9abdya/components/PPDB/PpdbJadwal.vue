<template>
  <section id="jadwal" class="py-16 md:py-[72px] bg-sma-abu-terang">
    <div class="max-w-[1200px] mx-auto px-4 md:px-6">
      <div class="mb-10">
        <span
          class="flex items-center gap-1.5 text-[11px] font-bold tracking-[2px] uppercase text-sma-biru-muda mb-2"
        >
          <IconCalendar class="w-3.5 h-3.5" /> Kalender PPDB
        </span>
        <h2 class="font-bold text-sma-teks" style="font-size: clamp(22px, 3vw, 32px)">
          Jadwal <span class="text-sma-biru">Pelaksanaan</span>
        </h2>
        <p class="text-sma-teks-abu text-sm leading-relaxed mt-2 max-w-lg">
          Perhatikan setiap tahapan jadwal agar tidak tertinggal proses pendaftaran.
        </p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div
          v-for="(jalur, index) in activeJalurWithJadwal"
          :key="jalur.id"
          class="bg-white rounded-2xl overflow-hidden shadow-card"
        >
          <div
            class="flex items-center gap-3 px-5 py-4 text-white"
            :style="{ background: getGradientForIndex(index) }"
          >
            <!-- Icon could be mapped, but for now let's use IconFlag as default -->
            <component :is="getIconForIndex(index)" class="text-xl" />
            <h3 class="font-bold text-sm">Jalur {{ jalur.name }}</h3>
          </div>
          <div>
            <div
              v-if="!jalur.jadwal.length"
              class="px-5 py-6 text-center text-sm text-gray-500 italic"
            >
              Belum ada jadwal untuk jalur ini.
            </div>
            <div
              v-else
              v-for="(row, i) in jalur.jadwal"
              :key="i"
              class="flex items-center justify-between px-5 py-3.5 gap-3"
              :class="i < jalur.jadwal.length - 1 ? 'border-b border-sma-abu' : ''"
            >
              <span class="text-[13px] font-medium text-sma-teks flex-1">{{ row.kegiatan }}</span>
              <span
                class="text-[12px] font-semibold text-white px-3 py-1 rounded-lg whitespace-nowrap"
                :class="{
                  'bg-sma-teks-abu': row.type === 'muted',
                  'bg-sma-aksen': row.type === 'accent',
                  'bg-sma-biru': !row.type,
                }"
              >
                {{ row.tgl }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Note -->
      <div
        v-if="ppdbData?.jadwal_note"
        class="mt-5 flex items-start gap-3 bg-sma-biru/[0.06] border border-sma-biru/20 rounded-xl px-5 py-4"
      >
        <IconInfoCircle class="text-sma-biru text-lg shrink-0 mt-0.5" />
        <p class="text-sm text-sma-teks-abu leading-relaxed whitespace-pre-line">
          <strong class="text-sma-teks">Catatan:</strong> {{ ppdbData.jadwal_note }}
        </p>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue';
import { usePpdbData } from './usePpdbData';
import { IconFlag, IconTrophy, IconInfoCircle, IconCalendar, IconStar } from '@tabler/icons-vue';

const { ppdbData } = usePpdbData();

const activeJalurWithJadwal = computed(() => {
  if (!ppdbData.value || !ppdbData.value.ppdbJalur) return [];

  return ppdbData.value.ppdbJalur.map((jalur) => {
    return {
      ...jalur,
      jadwal: ppdbData.value.ppdbJadwal?.filter((j) => j.jalur_id === jalur.id) || [],
    };
  });
});

const getGradientForIndex = (index) => {
  const gradients = [
    'linear-gradient(90deg,#0d4f82,#1a7abf)',
    'linear-gradient(90deg,#b85c0b,#f07b1a)',
    'linear-gradient(90deg,#1a7abf,#3aaee0)',
    'linear-gradient(90deg,#0d4f82,#3aaee0)',
    'linear-gradient(90deg,#c5650c,#f5a94a)',
  ];
  return gradients[index % gradients.length];
};

const getIconForIndex = (index) => {
  const icons = [IconFlag, IconTrophy, IconStar, IconCalendar];
  return icons[index % icons.length];
};
</script>
