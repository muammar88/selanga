<script setup lang="ts">
import { computed } from 'vue';
import dayjs from 'dayjs';
import 'dayjs/locale/id';
dayjs.locale('id');

const props = defineProps<{
  pengumuman: any;
}>();

const kategoriStyle: any = {
  Penting: {
    bg: 'rgba(220,38,38,0.1)',
    color: '#dc2626',
    border: 'rgba(220,38,38,0.3)',
    heroBg: '#dc2626',
  },
  Akademik: {
    bg: 'rgba(26,122,191,0.1)',
    color: '#1a7abf',
    border: 'rgba(26,122,191,0.25)',
    heroBg: '#1a7abf',
  },
  PPDB: {
    bg: 'rgba(99,102,241,0.1)',
    color: '#6366f1',
    border: 'rgba(99,102,241,0.25)',
    heroBg: '#6366f1',
  },
  Kegiatan: {
    bg: 'rgba(34,197,94,0.1)',
    color: '#16a34a',
    border: 'rgba(34,197,94,0.25)',
    heroBg: '#16a34a',
  },
  Keuangan: {
    bg: 'rgba(240,123,26,0.1)',
    color: '#f07b1a',
    border: 'rgba(240,123,26,0.25)',
    heroBg: '#f07b1a',
  },
};

const getStyle = (k: string) => {
  return kategoriStyle[k] || kategoriStyle.Akademik;
};

const style = computed(() => getStyle(props.pengumuman.kategori || 'Akademik'));
const formattedDate = computed(() => dayjs(props.pengumuman.created_at).format('D MMMM YYYY'));

const shareWA = () => {
  const url = encodeURIComponent(window.location.href);
  const title = encodeURIComponent(props.pengumuman.title);
  window.open(`https://wa.me/?text=${title}%20${url}`, '_blank');
};

const copyLink = () => {
  navigator.clipboard.writeText(window.location.href).then(() => {
    alert('Link tersalin ke clipboard');
  });
};
</script>

<template>
  <div v-if="pengumuman">
    <!-- ── HERO BANNER ── -->
    <div
      class="theme-hero relative py-10 md:py-14 overflow-hidden"
      style="background: linear-gradient(135deg, #0d4f82 0%, #1a7abf 60%, #3aaee0 100%)"
    >
      <div
        class="absolute inset-0 opacity-[0.04]"
        style="
          background-image: radial-gradient(#fff 1px, transparent 1px);
          background-size: 28px 28px;
        "
      ></div>
      <div class="max-w-[1200px] mx-auto px-4 md:px-6 relative z-10">
        <!-- Breadcrumb -->
        <div class="flex items-center gap-2 text-white/55 text-[12.5px] mb-4 flex-wrap">
          <router-link to="/" class="hover:text-white transition-colors no-underline"
            >Beranda</router-link
          >
          <i class="ti ti-chevron-right text-xs"></i>
          <router-link to="/pengumuman" class="hover:text-white transition-colors no-underline"
            >Pengumuman</router-link
          >
          <i class="ti ti-chevron-right text-xs"></i>
          <span class="text-white/80 line-clamp-1">{{ pengumuman.title }}</span>
        </div>

        <!-- Badge & Judul -->
        <div class="flex items-center gap-3 mb-3 flex-wrap">
          <span
            class="inline-block text-[12px] font-bold text-white px-3.5 py-1.5 rounded-full"
            :style="{ background: style.heroBg }"
            >{{ pengumuman.kategori || 'Pengumuman' }}</span
          >
          <span
            v-if="pengumuman.is_penting || pengumuman.status === 'Penting'"
            class="inline-block text-[12px] font-bold text-white px-3.5 py-1.5 rounded-full"
            style="background: #dc2626"
            >🔴 Penting</span
          >
        </div>
        <h1
          class="font-bold text-white leading-tight max-w-3xl mb-4"
          style="font-size: clamp(20px, 3.5vw, 36px); text-shadow: 0 2px 12px rgba(0, 0, 0, 0.2)"
        >
          {{ pengumuman.title }}
        </h1>
        <!-- Meta -->
        <div class="flex flex-wrap items-center gap-x-5 gap-y-2 text-white/70 text-[13px]">
          <span class="flex items-center gap-1.5"
            ><i class="ti ti-calendar text-sm"></i>{{ formattedDate }}</span
          >
          <span class="flex items-center gap-1.5"
            ><i class="ti ti-user text-sm"></i>{{ pengumuman.author || 'Admin' }}</span
          >
        </div>
      </div>
    </div>

    <!-- ── MAIN CONTENT ── -->
    <div class="max-w-[1200px] mx-auto px-4 md:px-6 py-10 md:py-14">
      <div class="flex gap-10 items-start">
        <article class="flex-1 min-w-0">
          <!-- Info box ikon besar -->
          <div
            class="flex items-center justify-center p-5 rounded-2xl mb-7 border"
            :style="{ background: style.bg, borderColor: style.border }"
          >
            <div class="text-5xl shrink-0">
              <i
                v-if="pengumuman.icon?.startsWith('ti ')"
                :class="pengumuman.icon"
                :style="{ color: style.color }"
              ></i>
              <span v-else>{{ pengumuman.icon || '📋' }}</span>
            </div>
            <div>
              <div
                class="text-[12px] font-bold uppercase tracking-wide mb-1"
                :style="{ color: style.color }"
              >
                {{ pengumuman.kategori || 'Pengumuman' }}
              </div>
              <div class="font-bold text-[15px] text-ink leading-snug">{{ pengumuman.title }}</div>
            </div>
          </div>

          <!-- Konten -->
          <div class="konten-pengumuman" v-html="pengumuman.content"></div>

          <!-- Share bar -->
          <div
            class="mt-8 p-5 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4"
            style="background: #f2f6fb"
          >
            <div>
              <div class="font-bold text-[14px] text-ink mb-0.5">Bagikan Pengumuman Ini</div>
              <div class="text-[12.5px] text-muted">Bantu sebarkan informasi penting ini</div>
            </div>
            <div class="flex gap-2.5">
              <button
                @click="shareWA"
                class="flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-semibold text-white border-none cursor-pointer font-sans transition-all hover:opacity-85"
                style="background: #25d366"
              >
                <i class="ti ti-brand-whatsapp"></i> WhatsApp
              </button>
              <button
                @click="copyLink"
                class="flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-semibold border cursor-pointer transition-all hover:border-primary hover:text-primary font-sans"
                style="border-color: #ddeaf5; color: #4a6078; background: white"
              >
                <i class="ti ti-link"></i> Salin Link
              </button>
            </div>
          </div>
        </article>

        <!-- Sidebar -->
        <aside class="hidden lg:flex flex-col gap-5 w-[280px] shrink-0">
          <router-link
            to="/pengumuman"
            class="flex items-center justify-center gap-2 py-3 rounded-2xl border border-border text-[13px] font-semibold text-primary bg-white no-underline transition-all hover:bg-primary hover:text-white hover:border-primary"
          >
            <i class="ti ti-arrow-left"></i> Semua Pengumuman
          </router-link>

          <div class="bg-white rounded-2xl p-5 shadow-card">
            <h3 class="font-bold text-[14px] text-ink mb-4">ℹ️ Detail</h3>
            <div class="space-y-3 text-[13px]">
              <div
                class="flex justify-between items-start gap-2 pb-3 border-b border-border last:border-b-0 last:pb-0"
              >
                <span class="text-muted text-[12.5px] shrink-0">Kategori</span>
                <span class="font-semibold text-ink text-[12.5px] text-right">{{
                  pengumuman.kategori || '-'
                }}</span>
              </div>
              <div
                class="flex justify-between items-start gap-2 pb-3 border-b border-border last:border-b-0 last:pb-0"
              >
                <span class="text-muted text-[12.5px] shrink-0">Tanggal</span>
                <span class="font-semibold text-ink text-[12.5px] text-right">{{
                  formattedDate
                }}</span>
              </div>
              <div
                class="flex justify-between items-start gap-2 pb-3 border-b border-border last:border-b-0 last:pb-0"
              >
                <span class="text-muted text-[12.5px] shrink-0">Penulis</span>
                <span class="font-semibold text-ink text-[12.5px] text-right">{{
                  pengumuman.author || 'Admin'
                }}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  </div>
</template>

<style>
/* Scoped styles are not used here to allow v-html styling */
.konten-pengumuman p {
  margin-bottom: 16px;
  line-height: 1.85;
  color: #111e2b;
  font-size: 15px;
}
.konten-pengumuman h3 {
  font-size: 18px;
  font-weight: 700;
  color: #0d4f82;
  margin: 24px 0 10px;
}
.konten-pengumuman ul {
  margin: 0 0 16px 0;
  padding: 0;
  list-style: none;
}
.konten-pengumuman ul li {
  padding: 5px 0 5px 22px;
  position: relative;
  color: #4a6078;
  font-size: 14px;
  line-height: 1.65;
}
.konten-pengumuman ul li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 14px;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #1a7abf;
}
.konten-pengumuman table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 18px;
  font-size: 13.5px;
}
.konten-pengumuman th {
  background: #0d4f82;
  color: white;
  padding: 10px 14px;
  text-align: left;
  font-weight: 600;
}
.konten-pengumuman td {
  padding: 9px 14px;
  border-bottom: 1px solid #ddeaf5;
  color: #111e2b;
}
.konten-pengumuman tr:nth-child(even) td {
  background: #f2f6fb;
}

.line-clamp-1 {
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
