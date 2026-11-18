<template>
  <div class="topbar hidden md:block bg-sma-biru-tua text-white/80 text-[12px] py-2">
    <div class="inner max-w-[1200px] mx-auto px-6 flex justify-between items-center gap-5">
      <div class="flex min-w-0 items-center">
        <div
          v-if="sekolah?.meta?.contact?.address || sekolah?.alamat"
          class="flex min-w-0 items-center gap-1.5 pr-3"
        >
          <IconMapPin class="h-[14px] w-[14px] text-white/70" />
          <span class="truncate max-w-[420px]"
            >{{ sekolah?.meta?.contact?.address || sekolah?.alamat
            }}{{
              sekolah?.kabupaten_kota && !sekolah?.meta?.contact?.address
                ? ', ' + sekolah.kabupaten_kota
                : ''
            }}</span
          >
        </div>
        <div
          v-if="sekolah?.meta?.contact?.email"
          class="hidden xl:flex items-center gap-1.5 px-3 border-l border-white/20"
        >
          <IconMail class="h-[14px] w-[14px] text-white/70" />
          <a
            :href="`mailto:${sekolah.meta.contact.email}`"
            class="truncate text-white/80 hover:text-white"
            >{{ sekolah.meta.contact.email }}</a
          >
        </div>
        <div
          v-if="sekolah?.meta?.contact?.phone"
          class="hidden lg:flex items-center gap-1.5 px-3 border-l border-white/20"
        >
          <IconPhone class="h-[14px] w-[14px] text-white/70" />
          <a
            :href="`tel:${sekolah.meta.contact.phone}`"
            class="truncate text-white/80 hover:text-white"
            >{{ sekolah.meta.contact.phone }}</a
          >
        </div>
      </div>
      <div class="flex shrink-0 items-center gap-4">
        <!-- Sosmed Icons -->
        <div
          class="flex items-center gap-2.5 mr-2 border-r border-white/20 pr-4"
          v-if="sekolah?.sosmed?.length"
        >
          <a
            v-for="s in sekolah.sosmed"
            :key="s.name"
            :href="s.url"
            target="_blank"
            rel="noopener noreferrer"
            class="text-white/60 hover:text-white transition-colors"
            :title="s.name"
            :aria-label="s.name"
          >
            <i :class="[s.icon, 'text-[15px]']"></i>
          </a>
        </div>
        <router-link
          to="/ekstrakurikuler"
          class="text-white/75 hover:text-sma-aksen-muda transition-colors no-underline whitespace-nowrap"
          >Ekstrakurikuler</router-link
        >
      </div>
    </div>
  </div>
</template>

<script setup>
import { IconMapPin, IconMail, IconPhone } from '@tabler/icons-vue';

defineProps({
  sekolah: {
    type: Object,
    default: () => ({}),
  },
});
</script>

<style scoped></style>
