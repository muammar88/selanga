<script setup lang="ts">
import { computed } from 'vue';
import {
  resolveSchoolSiteAddress,
  type SchoolSite,
} from '@/utils/schoolSite';

const props = defineProps<{
  site?: SchoolSite | null;
  schoolName?: string | null;
}>();

const siteName = computed(
  () => props.site?.name?.trim() || 'Nama site belum tersedia',
);
const address = computed(() => resolveSchoolSiteAddress(props.site));
const fallbackMessage = computed(() =>
  address.value.status === 'invalid'
    ? 'URL tidak valid'
    : 'URL belum tersedia',
);
const linkLabel = computed(() => {
  const school = props.schoolName?.trim();
  return `Buka situs ${address.value.host ?? 'sekolah'}${
    school ? ` untuk ${school}` : ''
  } di tab baru`;
});
</script>

<template>
  <div v-if="site" class="mx-auto min-w-0 max-w-56">
    <p class="break-words font-semibold text-slate-700">
      {{ siteName }}
    </p>
    <a
      v-if="address.href"
      :href="address.href"
      target="_blank"
      rel="noopener noreferrer"
      :title="address.href"
      :aria-label="linkLabel"
      class="mt-1 inline-flex min-w-0 items-center gap-1 rounded text-sm font-medium text-blue-700 underline decoration-blue-300 underline-offset-2 hover:text-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
    >
      <span class="min-w-0 break-all">{{ address.host }}</span>
      <span aria-hidden="true">↗</span>
    </a>
    <p v-else class="mt-1 text-xs font-medium text-slate-400">
      {{ fallbackMessage }}
    </p>
  </div>
  <span v-else class="text-slate-400">Site belum tersedia</span>
</template>
