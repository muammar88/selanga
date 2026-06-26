<script setup lang="ts">
import { computed } from 'vue';
import dayjs from 'dayjs';
import 'dayjs/locale/id';
dayjs.locale('id');

const props = defineProps<{
  pengumuman: any;
  uuid: string;
}>();

const kategoriStyle: any = {
  Penting: { bg: 'rgba(220,38,38,0.1)', color: '#dc2626', border: 'rgba(220,38,38,0.3)' },
  Akademik: { bg: 'rgba(26,122,191,0.1)', color: '#1a7abf', border: 'rgba(26,122,191,0.25)' },
  PPDB: { bg: 'rgba(99,102,241,0.1)', color: '#6366f1', border: 'rgba(99,102,241,0.25)' },
  Kegiatan: { bg: 'rgba(34,197,94,0.1)', color: '#16a34a', border: 'rgba(34,197,94,0.25)' },
  Keuangan: { bg: 'rgba(240,123,26,0.1)', color: '#f07b1a', border: 'rgba(240,123,26,0.25)' },
};

const getStyle = (k: string) => {
  return kategoriStyle[k] || { bg: 'rgba(26,122,191,0.1)', color: '#1a7abf', border: 'rgba(26,122,191,0.25)' };
};

const style = computed(() => getStyle(props.pengumuman.kategori || 'Akademik'));
const formattedDate = computed(() => dayjs(props.pengumuman.created_at).format('D MMMM YYYY'));

const stripHtml = (html: string) => {
  const tmp = document.createElement("DIV");
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || "";
};

const ringkasan = computed(() => {
  if (props.pengumuman.ringkasan) return props.pengumuman.ringkasan;
  return stripHtml(props.pengumuman.content || '').substring(0, 150) + '...';
});
</script>

<template>
  <router-link :to="`/pengumuman/${pengumuman.slug}`"
    class="bg-white rounded-2xl p-5 md:p-6 border-l-4 flex gap-4 items-start shadow-card no-underline text-ink transition-all hover:-translate-y-0.5 hover:shadow-[0_8px_32px_rgba(26,122,191,0.14)] group"
    :style="{ borderLeftColor: style.color }">
    <!-- Ikon -->
    <div class="w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0 mt-0.5"
      :style="{ background: style.bg }">
      <i v-if="pengumuman.icon?.startsWith('ti ')" :class="pengumuman.icon" :style="{ color: style.color }"></i>
      <span v-else>{{ pengumuman.icon || '📢' }}</span>
    </div>
    <!-- Konten -->
    <div class="flex-1 min-w-0">
      <div class="flex items-start justify-between gap-3 flex-wrap mb-1.5">
        <span class="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full"
          :style="{ background: style.bg, color: style.color }">
          {{ pengumuman.kategori || 'Pengumuman' }}
        </span>
        <span v-if="pengumuman.status === 'Penting' || pengumuman.is_penting"
          class="inline-block text-[10px] font-bold px-2.5 py-0.5 rounded-full text-white"
          style="background:#dc2626">🔴 Penting</span>
      </div>
      <h3
        class="font-bold text-[15px] md:text-[16px] text-ink mb-1.5 leading-snug group-hover:text-primary transition-colors line-clamp-2">
        {{ pengumuman.title }}
      </h3>
      <p class="text-[13px] text-muted leading-relaxed line-clamp-2 mb-3">{{ ringkasan }}</p>
      <div class="flex items-center justify-between flex-wrap gap-2">
        <div class="flex items-center gap-4 text-[12px] text-muted">
          <span class="flex items-center gap-1"><i class="ti ti-calendar text-sm"></i>{{ formattedDate }}</span>
          <span class="flex items-center gap-1"><i class="ti ti-user text-sm"></i>{{ pengumuman.author || 'Admin' }}</span>
        </div>
        <span class="text-[13px] font-semibold text-primary flex items-center gap-1 group-hover:gap-2 transition-all">
          Baca selengkapnya <i class="ti ti-arrow-right text-xs"></i>
        </span>
      </div>
    </div>
  </router-link>
</template>

<style scoped>
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
