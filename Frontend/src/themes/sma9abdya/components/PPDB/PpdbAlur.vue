<template>
  <section class="py-16 md:py-[72px] bg-white">
    <div class="max-w-[1200px] mx-auto px-4 md:px-6">

      <div class="text-center mb-12">
        <span class="flex items-center justify-center gap-1.5 text-[11px] font-bold tracking-[2px] uppercase text-sma-biru-muda mb-2">
          <IconClipboardList class="w-3.5 h-3.5" /> Prosedur
        </span>
        <h2 class="font-bold text-sma-teks" style="font-size:clamp(22px,3vw,32px)">
          Alur <span class="text-sma-biru">Pendaftaran</span>
        </h2>
        <p class="text-sma-teks-abu text-sm leading-relaxed mt-2 max-w-lg mx-auto">
          Ikuti langkah-langkah berikut untuk menyelesaikan proses pendaftaran PPDB.
        </p>
      </div>

      <!-- Steps — desktop: row with connector line, mobile: vertical -->
      <div class="relative">

        <!-- Horizontal connector (desktop only) -->
        <div class="hidden lg:block absolute top-[23px] left-[10%] right-[10%] h-0.5 bg-sma-abu z-0" />

        <div class="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-4 relative z-10">
          <div v-for="(step, i) in alurList" :key="i"
               class="flex lg:flex-col items-center lg:items-center gap-4 lg:gap-0 lg:text-center">

            <!-- Icon circle -->
            <div class="w-12 h-12 rounded-full flex items-center justify-center shrink-0 text-xl border-2 transition-all"
                 :class="{
                   'bg-sma-biru border-sma-biru text-white': step.status === 'done',
                   'bg-sma-aksen border-sma-aksen text-white shadow-[0_4px_14px_rgba(240,123,26,0.4)]': step.status === 'active',
                   'bg-white border-sma-abu text-sma-teks-abu': step.status === '',
                 }">
              <i :class="'ti ' + step.icon" />
            </div>

            <!-- Connector line on mobile -->
            <div v-if="i < alurList.length - 1"
                 class="lg:hidden w-0.5 h-6 bg-sma-abu self-stretch ml-[22px]" />

            <div class="lg:mt-4">
              <h4 class="font-bold text-[13.5px] text-sma-teks mb-1">{{ step.title }}</h4>
              <p class="text-sma-teks-abu text-[12px] leading-relaxed">{{ step.desc }}</p>

              <!-- Status badge -->
              <span v-if="step.status === 'done'"
                    class="inline-block mt-2 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-sma-biru/10 text-sma-biru">
                ✓ Selesai
              </span>
              <span v-if="step.status === 'active'"
                    class="inline-block mt-2 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-sma-aksen/15 text-sma-aksen">
                ● Sedang Berjalan
              </span>
            </div>
          </div>
        </div>
      </div>

    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { usePpdbData } from './usePpdbData'
import { IconClipboardList } from '@tabler/icons-vue'

const { ppdbData } = usePpdbData()

const alurList = computed(() => {
  return ppdbData.value?.ppdbAlur?.map(a => ({
    num: a.num,
    icon: a.icon,
    title: a.title,
    desc: a.description,
    status: a.status || '',
  })) || []
})
</script>
