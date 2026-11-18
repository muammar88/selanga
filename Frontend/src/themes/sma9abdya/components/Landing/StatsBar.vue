<template>
  <section class="stats-bar relative z-[3] bg-white" aria-label="Statistik sekolah">
    <div class="mx-auto max-w-[1200px] px-4 md:px-6">
      <dl
        class="stats-inner grid translate-y-0 grid-cols-2 overflow-hidden rounded-none border border-sma-abu bg-white shadow-[0_18px_40px_-28px_rgba(13,79,130,0.5)] md:-translate-y-8 md:grid-cols-4 md:rounded-2xl"
      >
        <div
          v-for="(stat, index) in stats"
          :key="stat.label"
          class="stat-item group relative flex min-w-0 items-center gap-3 px-4 py-5 md:px-6 md:py-6"
          :class="[
            index < stats.length - 1 ? 'border-r border-sma-abu' : '',
            index < 2 ? 'border-b border-sma-abu md:border-b-0' : '',
          ]"
        >
          <span
            class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sma-abu-terang text-sma-biru transition-colors group-hover:bg-sma-biru group-hover:text-white md:h-11 md:w-11 md:rounded-xl"
          >
            <component
              :is="stat.icon"
              class="h-4 w-4 md:h-5 md:w-5"
              :stroke="1.8"
              aria-hidden="true"
            />
          </span>
          <div class="min-w-0">
            <dd
              class="stat-angka text-xl font-extrabold leading-none text-sma-biru-tua md:text-2xl"
            >
              {{ stat.value }}
            </dd>
            <dt
              class="stat-label mt-1.5 text-[9px] font-semibold uppercase leading-tight tracking-normal text-sma-teks-abu md:text-[11px] md:tracking-[0.06em]"
            >
              {{ stat.label }}
            </dt>
          </div>
          <span
            class="absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 bg-sma-aksen transition-transform group-hover:scale-x-100"
          ></span>
        </div>
      </dl>
    </div>
  </section>
</template>

<script setup>
import { IconActivity, IconSchool, IconTrophy, IconUsers } from '@tabler/icons-vue';
import { computed } from 'vue';

const props = defineProps({
  data: {
    type: Object,
    default: () => ({}),
  },
});

const formatCount = (value) => Number(value || 0).toLocaleString('id-ID');

const stats = computed(() => [
  {
    value: formatCount(props.data?.total_siswa),
    label: 'Total Siswa',
    icon: IconUsers,
  },
  {
    value: formatCount(props.data?.total_pegawai),
    label: 'Tenaga Pendidik',
    icon: IconSchool,
  },
  {
    value: formatCount(props.data?.total_prestasi),
    label: 'Prestasi Tahun Ini',
    icon: IconTrophy,
  },
  {
    value: formatCount(props.data?.total_ekstrakurikuler),
    label: 'Ekstrakurikuler',
    icon: IconActivity,
  },
]);
</script>
