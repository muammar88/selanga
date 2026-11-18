<template>
  <section id="faq" class="py-16 md:py-[72px] bg-white">
    <div class="max-w-[1200px] mx-auto px-4 md:px-6">
      <div class="text-center mb-10">
        <span
          class="flex items-center justify-center gap-1.5 text-[11px] font-bold tracking-[2px] uppercase text-sma-biru-muda mb-2"
        >
          <IconQuestionMark class="w-3.5 h-3.5" /> Pertanyaan Umum
        </span>
        <h2 class="font-bold text-sma-teks" style="font-size: clamp(22px, 3vw, 32px)">
          FAQ <span class="text-sma-biru">PPDB</span>
        </h2>
        <p class="text-sma-teks-abu text-sm leading-relaxed mt-2 max-w-lg mx-auto">
          Jawaban atas pertanyaan yang paling sering ditanyakan calon peserta didik.
        </p>
      </div>

      <div class="max-w-[800px] mx-auto space-y-3">
        <div
          v-for="(f, i) in faqs"
          :key="i"
          class="bg-white rounded-2xl border-[1.5px] overflow-hidden transition-all"
          :class="openIndex === i ? 'border-sma-biru/30 shadow-card' : 'border-sma-abu'"
        >
          <!-- Question -->
          <button
            class="w-full flex items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-sma-abu-terang cursor-pointer border-none bg-transparent font-sans"
            :class="openIndex === i ? 'bg-sma-abu-terang' : ''"
            :aria-expanded="openIndex === i"
            :aria-controls="`faq-answer-${i}`"
            @click="toggle(i)"
          >
            <span class="font-semibold text-[14px] text-sma-teks flex-1">{{ f.q }}</span>
            <IconChevronDown
              class="text-lg transition-transform shrink-0"
              :class="openIndex === i ? 'rotate-180 text-sma-biru' : 'text-sma-teks-abu'"
            />
          </button>

          <!-- Answer -->
          <Transition name="accordion">
            <div
              v-if="openIndex === i"
              :id="`faq-answer-${i}`"
              class="px-5 pb-5 text-[13px] text-sma-teks-abu leading-relaxed"
            >
              {{ f.a }}
            </div>
          </Transition>
        </div>
      </div>

      <!-- Contact note -->
      <div
        v-if="whatsappNumber"
        class="max-w-[800px] mx-auto mt-8 flex flex-col sm:flex-row items-center gap-4 bg-sma-abu-terang rounded-2xl px-6 py-5"
      >
        <div class="flex items-center gap-3 flex-1">
          <div
            class="w-11 h-11 rounded-xl bg-sma-biru/10 flex items-center justify-center shrink-0"
          >
            <IconHeadset class="text-sma-biru text-xl" />
          </div>
          <div>
            <div class="font-bold text-sm text-sma-teks">Masih ada pertanyaan?</div>
            <div class="text-[12px] text-sma-teks-abu">Hubungi panitia PPDB kami</div>
          </div>
        </div>
        <div class="flex gap-3 flex-wrap justify-center sm:justify-end">
          <a
            :href="'https://wa.me/' + whatsappNumber"
            class="inline-flex items-center gap-2 text-[13px] font-semibold px-4 py-2 rounded-xl no-underline transition-all text-white"
            style="background: #25d366"
            target="_blank"
            rel="noopener noreferrer"
          >
            <IconBrandWhatsapp class="w-5 h-5" /> WhatsApp
          </a>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import { usePpdbData } from './usePpdbData';
import {
  IconChevronDown,
  IconHeadset,
  IconBrandWhatsapp,
  IconQuestionMark,
} from '@tabler/icons-vue';

const { faqData, ppdbData } = usePpdbData();

const whatsappNumber = computed(() => {
  const wa = ppdbData.value?.whatsapp;
  if (!wa) return null;

  // Format: strip non-digits, replace leading 0 with 62
  let clean = wa.replace(/\D/g, '');
  if (clean.startsWith('0')) clean = '62' + clean.substring(1);
  return clean;
});

const faqs = computed(() => {
  return (
    faqData.value?.map((f) => ({
      q: f.question,
      a: f.answer,
      open: f.is_open,
    })) || []
  );
});

const openIndex = ref(-1);

// set default open index when faqs are loaded
watch(
  faqs,
  (newFaqs) => {
    const defaultOpen = newFaqs.findIndex((f) => f.open);
    if (defaultOpen !== -1) {
      openIndex.value = defaultOpen;
    }
  },
  { immediate: true },
);

function toggle(i) {
  openIndex.value = openIndex.value === i ? -1 : i;
}
</script>

<style scoped>
.accordion-enter-active,
.accordion-leave-active {
  transition:
    max-height 0.3s ease,
    opacity 0.25s;
  overflow: hidden;
}
.accordion-enter-from,
.accordion-leave-to {
  max-height: 0;
  opacity: 0;
}
.accordion-enter-to,
.accordion-leave-from {
  max-height: 200px;
  opacity: 1;
}

.shadow-card {
  box-shadow: 0 4px 24px rgba(26, 122, 191, 0.12);
}
</style>
