
<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import FullScreenLoader from '@/components/Loader/FullScreenLoader.vue'

import PpdbTopbar  from './components/PPDB/PpdbTopbar.vue'
import PpdbHeader  from './components/PPDB/PpdbHeader.vue'
import PpdbHero    from './components/PPDB/PpdbHero.vue'
import PpdbJalur   from './components/PPDB/PpdbJalur.vue'
import PpdbAlur    from './components/PPDB/PpdbAlur.vue'
import PpdbJadwal  from './components/PPDB/PpdbJadwal.vue'
import PpdbSyarat  from './components/PPDB/PpdbSyarat.vue'
// import PpdbForm    from './components/PPDB/PpdbForm.vue'
import PpdbFaq     from './components/PPDB/PpdbFaq.vue'
import PpdbCta     from './components/PPDB/PpdbCta.vue'
import PpdbFooter  from './components/PPDB/PpdbFooter.vue'

const showTop = ref(false)
const isPageLoading = ref(true)

import { usePpdbData } from './components/PPDB/usePpdbData'
import NotFound from '@/views/errors/NotFoundView.vue'

const { fetchData, isLoading, isPpdbActive } = usePpdbData()

function onScroll () { showTop.value = window.scrollY > 400 }
function scrollTop () { window.scrollTo({ top: 0, behavior: 'smooth' }) }

onMounted(async () => {
  window.addEventListener('scroll', onScroll)
  await fetchData()
  isPageLoading.value = false
})
onUnmounted(() => window.removeEventListener('scroll', onScroll))
</script>

<template>
  <FullScreenLoader :show="isPageLoading" />
  
  <div v-if="!isPageLoading">
    <div v-if="isPpdbActive" class="min-h-screen bg-sma-abu-terang font-sans">
      <PpdbTopbar />
      <PpdbHeader />
      <PpdbHero />
      <PpdbJalur />
      <PpdbAlur />
      <PpdbJadwal />
      <PpdbSyarat />
      <!-- <PpdbForm /> -->
      <PpdbFaq />
      <PpdbCta />
      <PpdbFooter />

      <!-- Back to top -->
      <Transition name="fade">
        <button v-if="showTop"
                class="fixed bottom-6 right-6 w-11 h-11 rounded-full text-white flex items-center justify-center z-50 shadow-lg transition-all hover:-translate-y-0.5 border-none cursor-pointer"
                style="background:linear-gradient(135deg,#1a7abf,#0d4f82)"
                @click="scrollTop"
                aria-label="Kembali ke atas">
          <i class="ti ti-arrow-up text-lg" />
        </button>
      </Transition>
    </div>
    <NotFound v-else />
  </div>
</template>


<style scoped>
.fade-enter-active, .fade-leave-active { transition: opacity .25s, transform .25s; }
.fade-enter-from, .fade-leave-to { opacity: 0; transform: translateY(8px); }
</style>
