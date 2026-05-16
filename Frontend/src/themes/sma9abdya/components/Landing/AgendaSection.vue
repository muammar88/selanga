<template>
  <section id="agenda" class="bg-white py-11 md:py-[72px]">
    <div class="container max-w-[1200px] mx-auto px-4 md:px-6">
      <div
        class="section-header flex flex-wrap md:flex-nowrap gap-3 md:gap-0 items-start md:items-end justify-between mb-10"
      >
        <div>
          <span
            class="section-label inline-block text-[11px] font-bold tracking-[2px] uppercase text-sma-biru-muda mb-2"
            >📅 Jadwal Kegiatan</span
          >
          <h2
            class="section-title font-poppins text-2xl md:text-[32px] text-sma-teks leading-tight"
          >
            Agenda <span class="text-sma-biru">Sekolah</span>
          </h2>
        </div>
        <router-link
          to="/agenda"
          class="lihat-semua text-[13px] text-sma-biru no-underline font-semibold border-[1.5px] border-sma-biru py-2 px-[18px] rounded-[20px] transition-all whitespace-nowrap hover:bg-sma-biru hover:text-white"
          >Semua Agenda</router-link>
      </div>

      <div
        class="agenda-layout grid grid-cols-1 md:grid-cols-[1fr_1.4fr] gap-6 md:gap-10 items-start"
      >
        <!-- Kalender -->
        <div
          class="agenda-kalender bg-sma-abu-terang rounded-2xl p-[18px] md:p-6 md:sticky md:top-[100px]"
        >
          <div class="kal-header flex items-center justify-between mb-5">
            <button
              @click="prevMonth"
              class="kal-nav bg-transparent border-[1.5px] border-sma-abu w-8 h-8 rounded-lg cursor-pointer text-sma-teks-abu text-sm transition-all hover:bg-sma-biru hover:text-white hover:border-sma-biru"
            >
              ◀
            </button>
            <div class="kal-bulan font-poppins text-lg text-sma-biru-tua">
              {{ currentMonthName }}
            </div>
            <button
              @click="nextMonth"
              class="kal-nav bg-transparent border-[1.5px] border-sma-abu w-8 h-8 rounded-lg cursor-pointer text-sma-teks-abu text-sm transition-all hover:bg-sma-biru hover:text-white hover:border-sma-biru"
            >
              ▶
            </button>
          </div>
          <div class="kal-grid grid grid-cols-7 gap-1 text-center">
            <div
              v-for="hari in ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']"
              :key="hari"
              class="kal-hari-nama text-[10px] md:text-[11px] text-sma-teks-abu font-semibold py-1.5"
            >
              {{ hari }}
            </div>

            <div
              v-for="n in firstDayOfMonth"
              :key="'empty-' + n"
              class="kal-tgl kosong text-xs md:text-[13px] p-[5px_2px] md:p-[7px_4px] text-black/20 cursor-default"
            ></div>

            <div
              v-for="day in daysInMonth"
              :key="day.n"
              class="kal-tgl text-xs md:text-[13px] p-[5px_2px] md:p-[7px_4px] rounded-lg cursor-pointer text-sma-teks transition-all hover:bg-sma-abu"
              :class="{
                'ada-event text-sma-biru font-bold bg-sma-biru-muda/10': day.event,
                'hari-ini !bg-sma-biru !text-white font-bold': day.today,
              }"
            >
              {{ day.n }}
            </div>
          </div>
          <div
            class="mt-4 text-[10px] md:text-xs text-sma-teks-abu flex flex-wrap gap-x-4 gap-y-2 items-center"
          >
            <span class="flex items-center gap-1.5"
              ><span class="w-2.5 h-2.5 md:w-3 md:h-3 bg-sma-biru rounded-full inline-block"></span>
              Hari ini</span
            >
            <span class="flex items-center gap-1.5"
              ><span
                class="w-2.5 h-2.5 md:w-3 md:h-3 bg-sma-biru-muda/20 border border-sma-biru-muda rounded-full inline-block"
              ></span>
              Durasi kegiatan</span
            >
          </div>
        </div>

        <!-- Daftar Agenda -->
        <div class="agenda-daftar flex flex-col gap-4" v-if="data && data.length > 0">
          <router-link
            v-for="item in data"
            :key="item.id"
            class="agenda-item flex flex-wrap md:flex-nowrap gap-2.5 md:gap-5 bg-sma-abu-terang rounded-2xl p-[14px] md:p-5 border-l-4 border-sma-biru transition-all duration-[250ms] cursor-pointer no-underline text-inherit hover:translate-x-1.5 hover:border-l-sma-aksen hover:shadow-sma-shadow"
            :to="`/agenda/${item.id}`"
          >
            <div
              class="agenda-tgl text-center min-w-full md:min-w-[52px] bg-sma-biru-tua text-white rounded-lg md:rounded-[10px] p-[8px_12px] md:p-[10px_8px] shrink-0 h-fit flex md:flex-col items-center md:justify-start gap-2 md:gap-0"
            >
              <div class="angka font-poppins text-lg md:text-[26px] font-bold leading-none">
                {{ getDay(item.start_date) }}
              </div>
              <div class="bln text-[11px] uppercase tracking-[.5px] opacity-80">
                {{ getMonthShort(item.start_date) }}
              </div>
            </div>
            <div class="agenda-isi">
              <h4 class="text-[13.5px] md:text-[15px] font-bold mb-1.5 text-sma-biru-tua">
                {{ item.title }}
              </h4>
              <p class="text-xs md:text-[13px] text-sma-teks-abu leading-[1.55]">
                {{ item.description || '' }}
              </p>
              <span
                class="agenda-tag inline-block mt-2 text-[10.5px] font-bold py-[3px] px-2.5 rounded-[10px] bg-sma-biru/10 text-sma-biru"
              >
                {{ item.agenda_tags?.[0]?.tag?.name || 'Agenda' }}
              </span>
            </div>
          </router-link>
        </div>
        <div v-else class="text-center py-10 text-gray-500 text-sm">Belum ada agenda terdekat.</div>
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

    // Check if this date falls within any agenda range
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

const getDay = (dateString) => {
  const d = new Date(dateString);
  return d.getDate().toString().padStart(2, '0');
};

const getMonthShort = (dateString) => {
  const d = new Date(dateString);
  return monthNames[d.getMonth()].substring(0, 3);
};
</script>

<style scoped>
.shadow-sma-shadow {
  box-shadow: 0 4px 24px rgba(26, 122, 191, 0.12);
}
</style>
