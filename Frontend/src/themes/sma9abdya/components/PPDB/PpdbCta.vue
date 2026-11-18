<script setup>
import { usePpdbData } from './usePpdbData';
import { IconPencil, IconLock, IconClock, IconBrandWhatsapp, IconSchool } from '@tabler/icons-vue';

const { ppdbData, isRegistrationOpen, isRegistrationEnded, isRegistrationNotStarted } =
  usePpdbData();
</script>

<template>
  <section
    class="py-16 md:py-[72px] relative overflow-hidden"
    style="background: linear-gradient(135deg, #0d4f82, #1a7abf)"
  >
    <div
      class="absolute inset-0 opacity-[0.04]"
      style="
        background-image: radial-gradient(#fff 1px, transparent 1px);
        background-size: 28px 28px;
      "
    />
    <div class="absolute -top-20 -right-16 w-72 h-72 rounded-full bg-white opacity-[0.06]" />
    <div class="absolute -bottom-16 -left-10 w-64 h-64 rounded-full bg-white opacity-[0.06]" />

    <div class="max-w-[640px] mx-auto px-5 text-center relative z-10">
      <div class="mb-5 flex justify-center">
        <IconSchool class="w-12 h-12 text-white/90" />
      </div>
      <h2 class="font-bold text-white mb-4" style="font-size: clamp(22px, 3vw, 34px)">
        Siap Bergabung Bersama Kami?
      </h2>
      <p class="text-white/72 text-sm text-gray md:text-base leading-relaxed mb-8 max-w-md mx-auto">
        Temukan jalur pendaftaran yang sesuai, siapkan persyaratan, dan ikuti jadwal penerimaan
        peserta didik baru dengan saksama.
      </p>
      <div class="flex flex-col sm:flex-row gap-3 justify-center">
        <template v-if="isRegistrationOpen">
          <a
            href="#jalur"
            class="inline-flex items-center justify-center gap-2 font-bold text-sm px-8 py-3.5 rounded-full text-white no-underline transition-all hover:-translate-y-0.5"
            style="background: #f07b1a; box-shadow: 0 4px 16px rgba(240, 123, 26, 0.45)"
          >
            <IconPencil class="w-5 h-5" /> Daftar Sekarang
          </a>
        </template>
        <template v-else-if="isRegistrationEnded">
          <div
            class="inline-flex items-center justify-center gap-2 font-bold text-sm px-8 py-3.5 rounded-full text-white/50 bg-white/10 cursor-not-allowed"
            style="border: 1px solid rgba(255, 255, 255, 0.2)"
          >
            <IconLock class="w-5 h-5" /> Pendaftaran Ditutup
          </div>
        </template>
        <template v-else-if="isRegistrationNotStarted">
          <div
            class="inline-flex items-center justify-center gap-2 font-bold text-sm px-8 py-3.5 rounded-full text-white/50 bg-white/10 cursor-not-allowed"
            style="border: 1px solid rgba(255, 255, 255, 0.2)"
          >
            <IconClock class="w-5 h-5" /> Belum Dibuka
          </div>
        </template>

        <a
          v-if="ppdbData?.whatsapp"
          :href="`https://wa.me/${ppdbData.whatsapp}?text=Halo%20panitia%20PPDB%2C%20saya%20ingin%20bertanya%20seputar%20pendaftaran.`"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center justify-center gap-2 font-semibold text-sm px-8 py-3.5 rounded-full text-white no-underline transition-all hover:bg-white/15"
          style="border: 2px solid rgba(255, 255, 255, 0.5)"
        >
          <IconBrandWhatsapp class="w-5 h-5" /> Hubungi Kami
        </a>
        <router-link
          v-else
          to="/kontak"
          class="inline-flex items-center justify-center gap-2 font-semibold text-sm px-8 py-3.5 rounded-full text-white no-underline transition-all hover:bg-white/15"
          style="border: 2px solid rgba(255, 255, 255, 0.5)"
        >
          <IconBrandWhatsapp class="w-5 h-5" /> Hubungi Kami
        </router-link>
      </div>
    </div>
  </section>
</template>
