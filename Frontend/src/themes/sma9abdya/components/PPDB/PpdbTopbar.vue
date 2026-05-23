<script setup>
import { usePpdbData } from './usePpdbData'
import { IconMapPin, IconMail, IconPhone, IconArrowLeft } from '@tabler/icons-vue'
const { ppdbData } = usePpdbData()

// Helper to get meta values
const getMeta = (key, fallback = '') => {
  try {
    return ppdbData.value?.sekolah?.meta?.[key] || fallback
  } catch (e) {
    return fallback
  }
}
</script>

<template>
  <div class="hidden md:block bg-sma-biru-tua text-white/75 text-xs">
    <div class="max-w-[1200px] mx-auto px-6 py-1.5 flex justify-between items-center">
      <span class="flex items-center gap-1.5 flex-wrap">
        <span><IconMapPin class="w-3.5 h-3.5 inline-block -mt-0.5" /> {{ ppdbData?.sekolah?.alamat || 'Jl. Pendidikan No. 1, Selanga' }}</span>
        <span class="opacity-40">|</span>
        <span><IconMail class="w-3.5 h-3.5 inline-block -mt-0.5" /> {{ getMeta('email', 'ppdb@selanga.sch.id') }}</span>
        <span class="opacity-40">|</span>
        <span><IconPhone class="w-3.5 h-3.5 inline-block -mt-0.5" /> {{ getMeta('phone', '(0651) 123-4567') }}</span>
      </span>
      <div class="flex gap-4">
        <router-link to="/" class="hover:text-sma-aksen-muda transition-colors no-underline flex items-center gap-1"><IconArrowLeft class="w-3.5 h-3.5" /> Website Sekolah</router-link>
        <a href="/admin" class="hover:text-sma-aksen-muda transition-colors no-underline">Login Admin</a>
      </div>
    </div>
  </div>
</template>
