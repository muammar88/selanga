<script setup>
import { ref, computed } from 'vue'
import { usePpdbData } from './usePpdbData'
import { IconSchool, IconX } from '@tabler/icons-vue'

const { ppdbData, isRegistrationOpen } = usePpdbData()

const open = ref(false)

const navItems = computed(() => {
  const items = [
    { label: 'Beranda',       href: '/'        },
    { label: 'Jalur Masuk',   href: '#jalur'   },
    { label: 'Jadwal',        href: '#jadwal'  },
    { label: 'Persyaratan',   href: '#syarat'  },
    { label: 'FAQ',           href: '#faq'     },
  ]
  
  if (isRegistrationOpen.value) {
    items.splice(4, 0, { label: 'Daftar Online', href: '#daftar' })
    items.push({ label: 'Daftar Sekarang', href: '#daftar', cta: true })
  }
  
  return items
})
</script>

<template>
  <!-- Overlay mobile -->
  <div v-if="open" class="fixed inset-0 bg-black/45 backdrop-blur-sm z-[98]" @click="open=false" />

  <header class="bg-white border-b-[3px] border-sma-abu sticky top-0 z-[100] shadow-sm">
    <div class="max-w-[1200px] mx-auto px-4 md:px-6 h-[68px] flex items-center justify-between gap-4">

      <!-- Logo -->
      <router-link to="/" class="flex items-center gap-3 shrink-0 no-underline">
        <div v-if="!ppdbData?.sekolah?.logo" 
             class="w-[46px] h-[46px] min-w-[46px] rounded-full flex items-center justify-center text-white font-bold text-lg shrink-0"
             style="background:linear-gradient(135deg,#1a7abf,#0d4f82);box-shadow:0 2px 12px rgba(26,122,191,0.25)">
          {{ ppdbData?.sekolah?.name?.charAt(0) || 'S' }}
        </div>
        <img v-else :src="ppdbData.sekolah.logo" 
             class="w-[46px] h-[46px] min-w-[46px] rounded-full object-cover shrink-0 shadow-sm" />
        <div>
          <div class="font-bold text-sma-biru-tua text-[15px] leading-tight whitespace-nowrap">
            {{ ppdbData?.sekolah?.name || 'SMAN 1 Selanga' }}
          </div>
          <div class="text-[10px] text-sma-teks-abu whitespace-nowrap hidden sm:block">
            {{ ppdbData?.name || 'PPDB 2025/2026' }}
          </div>
        </div>
      </router-link>

      <!-- Desktop nav -->
      <nav class="hidden md:flex items-center gap-1 shrink-0">
        <template v-for="item in navItems" :key="item.label">
          <router-link v-if="item.href.startsWith('/')" :to="item.href"
             class="text-[13px] font-medium px-3 py-2 rounded-lg transition-all whitespace-nowrap no-underline"
             :class="item.cta
               ? 'text-white rounded-full px-5 font-semibold ml-2'
               : 'text-sma-teks hover:bg-sma-abu-terang hover:text-sma-biru'"
             :style="item.cta ? 'background:linear-gradient(90deg,#f07b1a,#f5a94a);box-shadow:0 2px 10px rgba(240,123,26,0.35)' : ''">
            <IconSchool v-if="item.cta" class="w-4 h-4 inline-block mr-1.5 -mt-0.5" />
            {{ item.label }}
          </router-link>
          <a v-else :href="item.href"
             class="text-[13px] font-medium px-3 py-2 rounded-lg transition-all whitespace-nowrap no-underline"
             :class="item.cta
               ? 'text-white rounded-full px-5 font-semibold ml-2'
               : 'text-sma-teks hover:bg-sma-abu-terang hover:text-sma-biru'"
             :style="item.cta ? 'background:linear-gradient(90deg,#f07b1a,#f5a94a);box-shadow:0 2px 10px rgba(240,123,26,0.35)' : ''">
            <IconSchool v-if="item.cta" class="w-4 h-4 inline-block mr-1.5 -mt-0.5" />
            {{ item.label }}
          </a>
        </template>
      </nav>

      <!-- Hamburger -->
      <button class="md:hidden flex flex-col justify-center gap-[5px] w-10 h-10 shrink-0 rounded-lg border-none cursor-pointer bg-transparent hover:bg-sma-abu-terang transition-colors"
              :class="{ open }" @click="open = !open" aria-label="Menu">
        <span class="block h-[2.5px] bg-sma-biru-tua rounded transition-all duration-300"
              :style="open ? 'transform:translateY(7.5px) rotate(45deg)' : ''" />
        <span class="block h-[2.5px] bg-sma-biru-tua rounded transition-all duration-300"
              :style="open ? 'opacity:0;transform:scaleX(0)' : ''" />
        <span class="block h-[2.5px] bg-sma-biru-tua rounded transition-all duration-300"
              :style="open ? 'transform:translateY(-7.5px) rotate(-45deg)' : ''" />
      </button>
    </div>
  </header>

  <!-- Mobile drawer -->
  <Transition name="drawer">
    <nav v-if="open"
         class="fixed top-0 right-0 h-screen z-[99] flex flex-col overflow-y-auto"
         style="width:min(300px,82vw);background:#0d4f82;box-shadow:-8px 0 40px rgba(0,0,0,0.3)">

      <!-- Drawer head -->
      <div class="flex items-center justify-between px-5 py-5 shrink-0" style="background:rgba(0,0,0,0.2)">
        <div class="flex items-center gap-2.5">
          <div v-if="!ppdbData?.sekolah?.logo" 
               class="w-9 h-9 rounded-full flex items-center justify-center font-bold shrink-0"
               style="background:#f07b1a;color:#0d4f82">
            {{ ppdbData?.sekolah?.name?.charAt(0) || 'S' }}
          </div>
          <img v-else :src="ppdbData.sekolah.logo" 
               class="w-9 h-9 rounded-full object-cover shrink-0" />
          <div>
            <div class="text-[13px] font-bold text-white leading-tight">
              {{ ppdbData?.sekolah?.name || 'SMAN 1 Selanga' }}
            </div>
            <div class="text-[10px] text-white/50">
              {{ ppdbData?.name || 'PPDB 2025/2026' }}
            </div>
          </div>
        </div>
        <button class="w-8 h-8 rounded-full flex items-center justify-center text-white cursor-pointer border transition-colors hover:bg-white/25"
                style="background:rgba(255,255,255,0.12);border-color:rgba(255,255,255,0.2)"
                @click="open = false"><IconX class="w-5 h-5" /></button>
      </div>

      <!-- Links -->
      <ul class="flex-1 flex flex-col gap-1 px-4 py-3 list-none m-0 p-0">
        <li v-for="item in navItems" :key="item.label">
          <router-link v-if="item.href.startsWith('/')" :to="item.href" @click="open = false"
             class="flex items-center gap-3 px-4 py-3 rounded-xl text-[14px] font-medium no-underline transition-all"
             :class="item.cta
               ? 'mt-2 justify-center font-bold text-sma-biru-tua'
               : 'text-white/85 hover:bg-white/10 hover:text-white'"
             :style="item.cta ? 'background:linear-gradient(90deg,#f07b1a,#f5a94a);border-radius:12px' : ''">
            <span v-if="!item.cta" class="w-1.5 h-1.5 rounded-full bg-white/30 shrink-0" />
            <IconSchool v-if="item.cta" class="w-5 h-5 inline-block mr-1" />
            {{ item.label }}
          </router-link>
          <a v-else :href="item.href" @click="open = false"
             class="flex items-center gap-3 px-4 py-3 rounded-xl text-[14px] font-medium no-underline transition-all"
             :class="item.cta
               ? 'mt-2 justify-center font-bold text-sma-biru-tua'
               : 'text-white/85 hover:bg-white/10 hover:text-white'"
             :style="item.cta ? 'background:linear-gradient(90deg,#f07b1a,#f5a94a);border-radius:12px' : ''">
            <span v-if="!item.cta" class="w-1.5 h-1.5 rounded-full bg-white/30 shrink-0" />
            <IconSchool v-if="item.cta" class="w-5 h-5 inline-block mr-1" />
            {{ item.label }}
          </a>
        </li>
      </ul>

      <div class="text-center text-[11px] text-white/30 py-4 border-t shrink-0"
           style="border-color:rgba(255,255,255,0.08)">
        © {{ new Date().getFullYear() }} {{ ppdbData?.sekolah?.name || 'SMAN 1 Selanga' }}
      </div>
    </nav>
  </Transition>
</template>

<style scoped>
.drawer-enter-active, .drawer-leave-active { transition: right .35s cubic-bezier(.77,0,.18,1); }
.drawer-enter-from, .drawer-leave-to { right: -100% !important; }
</style>
