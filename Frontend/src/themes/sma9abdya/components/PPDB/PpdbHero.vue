<template>
  <section class="theme-hero relative overflow-hidden py-14 md:py-20">
    <div
      class="absolute inset-0 opacity-[0.05]"
      aria-hidden="true"
      style="
        background-image: radial-gradient(#fff 1px, transparent 1px);
        background-size: 28px 28px;
      "
    ></div>

    <div class="mx-auto max-w-[1200px] px-4 md:px-6 relative z-10">
      <div class="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-14">
        <div>
          <div
            class="mb-5 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white"
          >
            <IconCalendarEvent class="text-sm" aria-hidden="true" />
            {{ ppdbData?.name || 'Penerimaan Peserta Didik Baru' }}
          </div>

          <h1 class="mb-4 text-[clamp(1.75rem,4vw,2.9rem)] font-extrabold leading-tight text-white">
            Penerimaan Peserta<br />
            <span class="text-sma-aksen-muda">Didik Baru</span>
          </h1>

          <p
            v-if="ppdbData?.description"
            class="mb-8 max-w-xl text-sm leading-7 text-white/75 md:text-base"
          >
            {{ ppdbData.description }}
          </p>

          <div class="flex flex-wrap gap-3">
            <a v-if="isRegistrationOpen" href="#jalur" class="theme-button-primary">
              <IconPencil class="h-5 w-5" aria-hidden="true" /> Daftar Sekarang
            </a>
            <div
              v-else
              class="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-6 py-3 text-sm font-bold text-white/55"
              aria-disabled="true"
            >
              <IconLock v-if="isRegistrationEnded" class="h-5 w-5" aria-hidden="true" />
              <IconClock v-else class="h-5 w-5" aria-hidden="true" />
              {{ isRegistrationEnded ? 'Pendaftaran Ditutup' : 'Belum Dibuka' }}
            </div>
            <a
              href="#jalur"
              class="inline-flex min-h-[46px] items-center gap-2 rounded-xl border border-white/40 px-6 py-3 text-sm font-semibold text-white no-underline transition hover:bg-white/10"
            >
              <IconInfoCircle class="h-5 w-5" aria-hidden="true" /> Info Selengkapnya
            </a>
          </div>

          <div class="mt-9 grid grid-cols-3 gap-3">
            <div
              v-for="item in stats"
              :key="item.label"
              class="rounded-xl bg-white/10 p-3 text-center"
            >
              <div class="text-lg font-extrabold text-sma-aksen-muda">{{ item.value }}</div>
              <div class="mt-1 text-[10px] uppercase tracking-wide text-white/60">
                {{ item.label }}
              </div>
            </div>
          </div>
        </div>

        <div
          class="rounded-2xl border border-white/20 bg-white/10 p-5 shadow-2xl shadow-black/10 backdrop-blur-md md:p-7"
        >
          <div
            class="mb-5 flex items-center justify-center gap-2 text-center text-xs font-bold uppercase tracking-[0.12em] text-white/70"
          >
            <IconHourglass class="h-4 w-4" aria-hidden="true" />
            {{ isRegistrationEnded ? 'Pendaftaran Telah Ditutup' : 'Waktu Pendaftaran Tersisa' }}
          </div>

          <div class="mb-6 grid grid-cols-4 gap-2 md:gap-3" aria-label="Hitung mundur pendaftaran">
            <div
              v-for="item in countdown"
              :key="item.label"
              class="rounded-xl bg-white/10 py-3 text-center"
            >
              <div class="text-[clamp(1.25rem,3vw,2rem)] font-extrabold leading-none text-white">
                {{ item.value }}
              </div>
              <div class="mt-1.5 text-[9px] uppercase tracking-wider text-white/60">
                {{ item.label }}
              </div>
            </div>
          </div>

          <div class="space-y-2.5">
            <div class="flex items-center gap-3 rounded-xl bg-white/10 p-3.5">
              <div
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sma-aksen/30 text-white"
              >
                <IconClipboardList class="h-5 w-5" aria-hidden="true" />
              </div>
              <div class="min-w-0">
                <div class="text-xs font-semibold text-white">Kuota Pendaftaran</div>
                <div class="mt-0.5 text-[11px] text-white/60">
                  {{ stats[0].value }} kursi untuk {{ stats[1].value }} jalur
                </div>
              </div>
            </div>
            <div class="flex items-center gap-3 rounded-xl bg-white/10 p-3.5">
              <div
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sma-aksen/30 text-white"
              >
                <IconSchool class="h-5 w-5" aria-hidden="true" />
              </div>
              <div class="min-w-0">
                <div class="text-xs font-semibold text-white">Status Pendaftaran</div>
                <div class="mt-0.5 text-[11px] text-white/60">{{ registrationStatusText }}</div>
              </div>
            </div>
            <div class="flex items-center gap-3 rounded-xl bg-white/10 p-3.5">
              <div
                class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sma-aksen/30 text-white"
              >
                <IconCalendarEvent class="h-5 w-5" aria-hidden="true" />
              </div>
              <div class="min-w-0">
                <div class="text-xs font-semibold text-white">Periode Pendaftaran</div>
                <div class="mt-0.5 text-[11px] text-white/60">{{ registrationPeriod }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import {
  IconCalendarEvent,
  IconClipboardList,
  IconClock,
  IconHourglass,
  IconInfoCircle,
  IconLock,
  IconPencil,
  IconSchool,
} from '@tabler/icons-vue';
import { usePpdbData } from './usePpdbData';

const { ppdbData, isRegistrationOpen, isRegistrationEnded } = usePpdbData();

const registrationStatusText = computed(() => {
  if (isRegistrationOpen.value) return 'Dibuka';
  if (isRegistrationEnded.value) return 'Ditutup';
  return 'Belum dibuka';
});

const formatDate = (value) => {
  if (!value) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
};

const registrationPeriod = computed(() => {
  if (!ppdbData.value?.start_date || !ppdbData.value?.end_date) return 'Jadwal belum tersedia';
  return `${formatDate(ppdbData.value.start_date)} - ${formatDate(ppdbData.value.end_date)}`;
});

const stats = computed(() => {
  const paths = ppdbData.value?.ppdbJalur || [];
  const totalKuota = paths.reduce((total, item) => total + (item.kuota || 0), 0);
  return [
    { value: totalKuota || '---', label: 'Kuota Total' },
    { value: paths.length || '---', label: 'Jalur Masuk' },
    { value: registrationStatusText.value, label: 'Status' },
  ];
});

const countdown = ref([
  { value: '00', label: 'Hari' },
  { value: '00', label: 'Jam' },
  { value: '00', label: 'Menit' },
  { value: '00', label: 'Detik' },
]);

const pad = (value) => String(value).padStart(2, '0');

const tick = () => {
  if (!ppdbData.value?.end_date) return;
  const end = new Date(ppdbData.value.end_date);
  end.setHours(23, 59, 59, 999);
  const difference = Math.max(0, end.getTime() - Date.now());
  countdown.value = [
    { value: pad(Math.floor(difference / 86400000)), label: 'Hari' },
    { value: pad(Math.floor((difference % 86400000) / 3600000)), label: 'Jam' },
    { value: pad(Math.floor((difference % 3600000) / 60000)), label: 'Menit' },
    { value: pad(Math.floor((difference % 60000) / 1000)), label: 'Detik' },
  ];
};

let timer;
onMounted(() => {
  tick();
  timer = window.setInterval(tick, 1000);
});
onUnmounted(() => window.clearInterval(timer));
</script>
