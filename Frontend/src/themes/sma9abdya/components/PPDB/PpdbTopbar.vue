<script setup>
import { usePpdbData } from './usePpdbData'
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
      <span>
        📍 {{ ppdbData?.sekolah?.alamat || 'Jl. Pendidikan No. 1, Selanga' }} &nbsp;|&nbsp; 
        ✉ {{ getMeta('email', 'ppdb@selanga.sch.id') }} &nbsp;|&nbsp; 
        ☎ {{ getMeta('phone', '(0651) 123-4567') }}
      </span>
      <div class="flex gap-4">
        <router-link to="/" class="hover:text-sma-aksen-muda transition-colors no-underline">← Website Sekolah</router-link>
        <a href="/admin" class="hover:text-sma-aksen-muda transition-colors no-underline">Login Admin</a>
      </div>
    </div>
  </div>
</template>
