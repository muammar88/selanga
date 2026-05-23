<script setup>
import { computed } from 'vue'
import { usePpdbData } from './usePpdbData'
import { IconCheck, IconArrowRight, IconSchool, IconHome, IconTrophy, IconHeart } from '@tabler/icons-vue'

const { ppdbData, isRegistrationOpen } = usePpdbData()

const getIconComponent = (iconStr) => {
  if (iconStr === '🏠') return IconHome;
  if (iconStr === '🏆') return IconTrophy;
  if (iconStr === '💛') return IconHeart;
  return null;
}

const jalurList = computed(() => {
  return ppdbData.value?.ppdbJalur?.map(j => ({
    id: j.id,
    tag: j.tag,
    tagType: j.tag_type,
    icon: j.icon,
    title: j.name,
    desc: j.description,
    syarat: j.syarat?.map(s => s.description) || [],
    kuota: j.kuota,
    persen: j.persen,
    featured: j.featured,
  })) || []
})
</script>

<template>
  <section id="jalur" class="py-16 md:py-[72px] bg-sma-abu-terang">
    <div class="max-w-[1200px] mx-auto px-4 md:px-6">

      <!-- Header -->
      <div class="mb-10">
        <span class="flex items-center gap-1.5 text-[11px] font-bold tracking-[2px] uppercase text-sma-biru-muda mb-2">
          <IconSchool class="w-3.5 h-3.5" /> Jalur Penerimaan
        </span>
        <h2 class="font-bold text-sma-teks" style="font-size:clamp(22px,3vw,32px)">
          Pilih <span class="text-sma-biru">Jalur Masuk</span> Anda
        </h2>
        <p class="text-sma-teks-abu text-sm leading-relaxed mt-2 max-w-lg">
          Terdapat {{ jalurList.length }} jalur penerimaan. Pastikan Anda memenuhi syarat sebelum mendaftar.
        </p>
      </div>

      <!-- Cards -->
      <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div v-for="j in jalurList" :key="j.id"
             class="rounded-2xl p-6 border-2 transition-all duration-300 relative overflow-hidden group hover:-translate-y-1 hover:shadow-card"
             :class="j.featured
               ? 'border-sma-aksen bg-gradient-to-br from-orange-50 to-white'
               : 'border-sma-abu bg-white hover:border-sma-biru-muda'">

          <!-- Top accent bar -->
          <div class="absolute top-0 left-0 right-0 h-1 rounded-t-2xl"
               :style="j.featured
                 ? 'background:linear-gradient(90deg,#f07b1a,#f5a94a)'
                 : 'background:linear-gradient(90deg,#1a7abf,#3aaee0)'" />

          <!-- Tag -->
          <span class="inline-block text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-wide mb-4"
                :class="j.featured
                  ? 'bg-sma-aksen/10 text-sma-aksen'
                  : 'bg-sma-biru/10 text-sma-biru'">
            {{ j.tag }}
          </span>

          <div class="mb-3" :class="j.featured ? 'text-sma-aksen' : 'text-sma-biru'">
            <component v-if="getIconComponent(j.icon)" :is="getIconComponent(j.icon)" class="w-10 h-10" />
            <span v-else class="text-4xl">{{ j.icon }}</span>
          </div>
          <h3 class="font-bold text-[17px] text-sma-teks mb-2">{{ j.title }}</h3>
          <p class="text-sma-teks-abu text-[13px] leading-relaxed mb-4">{{ j.desc }}</p>

          <!-- Syarat list -->
          <ul class="space-y-2 mb-5">
            <li v-for="s in j.syarat" :key="s"
                class="flex items-start gap-2 text-[12.5px] text-sma-teks-abu">
              <IconCheck class="mt-0.5 shrink-0"
                 :class="j.featured ? 'text-sma-aksen' : 'text-sma-biru'" />
              {{ s }}
            </li>
          </ul>

          <!-- Kuota -->
          <div class="flex items-center justify-between px-4 py-3 rounded-xl bg-sma-abu-terang text-sm">
            <div>
              <span class="font-extrabold text-xl"
                    :class="j.featured ? 'text-sma-aksen' : 'text-sma-biru'">
                {{ j.kuota }}
              </span>
              <div class="text-sma-teks-abu text-[11px] mt-0.5">Kursi Tersedia</div>
            </div>
            <span class="font-bold text-sma-teks-abu text-xs">{{ j.persen }} Kuota</span>
          </div>

          <!-- CTA -->
          <template v-if="isRegistrationOpen">
            <a href="#daftar"
               class="mt-4 flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-[13px] font-semibold no-underline transition-all"
               :class="j.featured
                 ? 'bg-sma-aksen text-white hover:bg-sma-aksen-muda'
                 : 'bg-sma-biru/10 text-sma-biru hover:bg-sma-biru hover:text-white'">
              Daftar Jalur Ini <IconArrowRight class="text-sm" />
            </a>
          </template>
          <template v-else>
            <div class="mt-4 flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-[13px] font-semibold text-sma-teks-abu bg-sma-abu-terang cursor-not-allowed">
               Pendaftaran Belum Dibuka
            </div>
          </template>
        </div>
      </div>
    </div>
  </section>
</template>
