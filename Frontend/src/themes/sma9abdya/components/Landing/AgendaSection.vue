<template>
  <section id="agenda" class="theme-section bg-white">
    <div class="theme-container">
      <div class="mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-10">
        <div>
          <span class="section-kicker">
            <i class="ti ti-calendar-event" aria-hidden="true"></i>
            Jadwal Kegiatan
          </span>
          <h2 class="section-title">Agenda <span class="text-sma-biru">Sekolah</span></h2>
        </div>
        <router-link to="/agenda" class="theme-button-secondary !min-h-10 !px-4 !py-2">
          Semua Agenda
          <i class="ti ti-arrow-right" aria-hidden="true"></i>
        </router-link>
      </div>

      <div
        class="grid grid-cols-1 items-start gap-6 md:grid-cols-[minmax(280px,0.85fr)_minmax(0,1.4fr)] md:gap-8"
      >
        <div class="theme-card bg-sma-abu-terang p-5 md:sticky md:top-[104px] md:p-6">
          <div class="mb-5 flex items-center justify-between gap-3">
            <button
              type="button"
              class="flex h-11 w-11 items-center justify-center rounded-xl border border-sma-abu bg-white text-sma-biru-tua transition hover:border-sma-biru hover:text-sma-biru"
              aria-label="Bulan sebelumnya"
              @click="prevMonth"
            >
              <i class="ti ti-chevron-left" aria-hidden="true"></i>
            </button>
            <div class="text-center">
              <div class="text-[10px] font-bold uppercase tracking-[0.14em] text-sma-biru">
                Kalender
              </div>
              <div class="mt-1 text-base font-bold text-sma-biru-tua">{{ currentMonthName }}</div>
            </div>
            <button
              type="button"
              class="flex h-11 w-11 items-center justify-center rounded-xl border border-sma-abu bg-white text-sma-biru-tua transition hover:border-sma-biru hover:text-sma-biru"
              aria-label="Bulan berikutnya"
              @click="nextMonth"
            >
              <i class="ti ti-chevron-right" aria-hidden="true"></i>
            </button>
          </div>

          <div class="grid grid-cols-7 gap-1 text-center">
            <div
              v-for="hari in ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']"
              :key="hari"
              class="py-1.5 text-[10px] font-bold uppercase tracking-wide text-sma-teks-abu"
            >
              {{ hari }}
            </div>
            <div v-for="n in firstDayOfMonth" :key="`empty-${n}`" class="min-h-9"></div>
            <div
              v-for="day in daysInMonth"
              :key="day.n"
              class="flex min-h-9 items-center justify-center rounded-lg text-xs text-sma-teks"
              :class="{
                'bg-sma-biru/10 font-bold text-sma-biru': day.event && !day.today,
                'bg-sma-biru font-bold text-white shadow-sm': day.today,
              }"
            >
              {{ day.n }}
            </div>
          </div>

          <div
            class="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-sma-abu pt-4 text-[11px] text-sma-teks-abu"
          >
            <span class="inline-flex items-center gap-1.5">
              <span class="h-2.5 w-2.5 rounded-full bg-sma-biru"></span> Hari ini
            </span>
            <span class="inline-flex items-center gap-1.5">
              <span class="h-2.5 w-2.5 rounded-full bg-sma-biru/20 ring-1 ring-sma-biru"></span>
              Agenda
            </span>
          </div>
        </div>

        <div v-if="data?.length" class="agenda-daftar flex flex-col gap-3">
          <router-link
            v-for="item in data"
            :key="item.id"
            to="/agenda"
            class="agenda-item theme-card theme-card-interactive group grid grid-cols-[58px_minmax(0,1fr)] gap-4 overflow-hidden p-4 text-inherit no-underline md:grid-cols-[64px_minmax(0,1fr)] md:p-5"
          >
            <div
              class="flex h-[62px] flex-col items-center justify-center rounded-xl bg-sma-biru-tua px-2 text-center text-white md:h-[68px]"
            >
              <span class="text-2xl font-extrabold leading-none md:text-[28px]">{{
                getDay(item.start_date)
              }}</span>
              <span class="mt-1 text-[10px] font-bold uppercase tracking-widest text-white/65">{{
                getMonthShort(item.start_date)
              }}</span>
            </div>
            <div class="min-w-0 self-center">
              <div class="mb-1.5 flex flex-wrap items-center gap-2">
                <span
                  class="rounded-full bg-sma-biru/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-sma-biru"
                >
                  {{ item.agenda_tags?.[0]?.tag?.name || 'Agenda' }}
                </span>
              </div>
              <h3
                class="text-sm font-bold leading-snug text-sma-teks transition-colors group-hover:text-sma-biru md:text-[15px]"
              >
                {{ item.title }}
              </h3>
              <p
                v-if="item.description"
                class="mt-1.5 line-clamp-2 text-xs leading-6 text-sma-teks-abu"
              >
                {{ item.description }}
              </p>
              <span
                class="mt-2 inline-flex items-center gap-1.5 text-[11px] font-semibold text-sma-biru"
              >
                Buka agenda
                <i
                  class="ti ti-arrow-right transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                ></i>
              </span>
            </div>
          </router-link>
        </div>

        <div v-else class="theme-empty">
          <i class="ti ti-calendar-off mb-3 text-4xl text-sma-teks-abu" aria-hidden="true"></i>
          <h3 class="font-bold">Belum ada agenda</h3>
          <p class="text-sm text-sma-teks-abu">Agenda kegiatan terdekat akan tampil di sini.</p>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, ref } from 'vue';

const props = defineProps({
  data: {
    type: Array,
    default: () => [],
  },
});

const today = new Date();
const currentMonth = ref(today.getMonth());
const currentYear = ref(today.getFullYear());

const monthNames = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];
const currentMonthName = computed(() => `${monthNames[currentMonth.value]} ${currentYear.value}`);
const firstDayOfMonth = computed(() => new Date(currentYear.value, currentMonth.value, 1).getDay());

const daysInMonth = computed(() => {
  const days = [];
  const lastDay = new Date(currentYear.value, currentMonth.value + 1, 0).getDate();

  for (let i = 1; i <= lastDay; i++) {
    const dateToCheck = new Date(currentYear.value, currentMonth.value, i);
    dateToCheck.setHours(0, 0, 0, 0);
    const isToday =
      today.getDate() === i &&
      today.getMonth() === currentMonth.value &&
      today.getFullYear() === currentYear.value;
    const hasEvent = props.data.some((agenda) => {
      const start = new Date(agenda.start_date);
      start.setHours(0, 0, 0, 0);
      const end = agenda.end_date ? new Date(agenda.end_date) : new Date(agenda.start_date);
      end.setHours(23, 59, 59, 999);
      return dateToCheck >= start && dateToCheck <= end;
    });

    days.push({ n: i, today: isToday, event: hasEvent });
  }
  return days;
});

const prevMonth = () => {
  if (currentMonth.value === 0) {
    currentMonth.value = 11;
    currentYear.value--;
  } else {
    currentMonth.value--;
  }
};

const nextMonth = () => {
  if (currentMonth.value === 11) {
    currentMonth.value = 0;
    currentYear.value++;
  } else {
    currentMonth.value++;
  }
};

const getDay = (dateString) => new Date(dateString).getDate().toString().padStart(2, '0');
const getMonthShort = (dateString) => monthNames[new Date(dateString).getMonth()].substring(0, 3);
</script>
