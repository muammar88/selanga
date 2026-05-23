<template>
  <section id="syarat" class="py-16 md:py-[72px] bg-white">
    <div class="max-w-[1200px] mx-auto px-4 md:px-6">

      <div class="text-center mb-10">
        <span class="flex items-center justify-center gap-1.5 text-[11px] font-bold tracking-[2px] uppercase text-sma-biru-muda mb-2">
          <IconFile class="w-3.5 h-3.5" /> Dokumen
        </span>
        <h2 class="font-bold text-sma-teks" style="font-size:clamp(22px,3vw,32px)">
          Persyaratan <span class="text-sma-biru">Pendaftaran</span>
        </h2>
        <p class="text-sma-teks-abu text-sm leading-relaxed mt-2 max-w-lg mx-auto">
          Siapkan dokumen-dokumen berikut sebelum melakukan pendaftaran online.
        </p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">

        <!-- Dokumen Wajib -->
        <div class="bg-white border-2 border-sma-abu rounded-2xl p-6 hover:border-sma-biru-muda hover:shadow-card transition-all">
          <h3 class="font-bold text-[15px] text-sma-biru-tua mb-5 flex items-center gap-2.5">
            <IconCertificate class="text-[18px] text-sma-biru" />
            Dokumen Wajib Semua Jalur
          </h3>
          <ul class="space-y-3">
            <li v-for="s in syaratUmum" :key="s"
                class="flex items-start gap-3 text-[13px] text-sma-teks-abu leading-relaxed">
              <IconCircleCheck class="text-sma-biru text-[15px] mt-0.5 shrink-0" />
              {{ s }}
            </li>
          </ul>
        </div>

        <!-- Dokumen Tambahan -->
        <div class="flex flex-col gap-5">

          <!-- Prestasi -->
          <div class="bg-orange-50 border-2 border-sma-aksen/30 rounded-2xl p-6 hover:border-sma-aksen hover:shadow-card transition-all">
            <h3 class="font-bold text-[15px] text-sma-aksen mb-4 flex items-center gap-2.5">
              <IconTrophy class="text-[18px]" />
              Tambahan Jalur Prestasi
            </h3>
            <ul class="space-y-3">
              <li v-for="s in syaratPrestasi" :key="s"
                  class="flex items-start gap-3 text-[13px] text-sma-teks-abu leading-relaxed">
                <IconCircleCheck class="text-sma-aksen text-[15px] mt-0.5 shrink-0" />
                {{ s }}
              </li>
            </ul>
          </div>

          <!-- Afirmasi -->
          <div class="bg-yellow-50 border-2 border-yellow-300/50 rounded-2xl p-6 hover:border-yellow-400 hover:shadow-card transition-all">
            <h3 class="font-bold text-[15px] text-yellow-700 mb-4 flex items-center gap-2.5">
              <IconHeart class="text-[18px]" />
              Tambahan Jalur Afirmasi
            </h3>
            <ul class="space-y-3">
              <li v-for="s in syaratAfirmasi" :key="s"
                  class="flex items-start gap-3 text-[13px] text-sma-teks-abu leading-relaxed">
                <IconCircleCheck class="text-yellow-600 text-[15px] mt-0.5 shrink-0" />
                {{ s }}
              </li>
            </ul>
          </div>
        </div>
      </div>

      <!-- Download box -->
      <div class="mt-8 bg-sma-abu-terang rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-5">
        <div class="flex items-center gap-4">
          <div class="w-12 h-12 rounded-xl bg-sma-biru/10 flex items-center justify-center shrink-0">
            <IconDownload class="text-sma-biru text-2xl" />
          </div>
          <div>
            <div class="font-bold text-sm text-sma-teks">Unduh Checklist Dokumen</div>
            <div class="text-[12px] text-sma-teks-abu mt-0.5">PDF panduan lengkap persyaratan semua jalur PPDB 2025/2026</div>
          </div>
        </div>
        <a href="#"
           class="inline-flex items-center gap-2 font-semibold text-sm px-5 py-2.5 rounded-xl no-underline transition-all whitespace-nowrap"
           style="background:linear-gradient(90deg,#1a7abf,#3aaee0);color:white;box-shadow:0 3px 12px rgba(26,122,191,0.3)">
          <IconFileDownload class="w-5 h-5" /> Unduh PDF
        </a>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { usePpdbData } from './usePpdbData'
import { IconCertificate, IconCircleCheck, IconTrophy, IconHeart, IconDownload, IconFileDownload, IconFile } from '@tabler/icons-vue'

const { ppdbData } = usePpdbData()

const syaratUmum = computed(() => {
  if (!ppdbData.value) return []
  return ppdbData.value.ppdbSyarat?.filter(s => !s.jalur_id).map(s => s.description) || []
})

const syaratPrestasi = computed(() => {
  if (!ppdbData.value) return []
  const prestasiId = ppdbData.value.ppdbJalur?.find(j => j.name.toLowerCase().includes('prestasi'))?.id
  return ppdbData.value.ppdbSyarat?.filter(s => s.jalur_id === prestasiId).map(s => s.description) || []
})

const syaratAfirmasi = computed(() => {
  if (!ppdbData.value) return []
  const afirmasiId = ppdbData.value.ppdbJalur?.find(j => j.name.toLowerCase().includes('afirmasi'))?.id
  return ppdbData.value.ppdbSyarat?.filter(s => s.jalur_id === afirmasiId).map(s => s.description) || []
})
</script>
