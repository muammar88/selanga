<template>
  <section id="pengumuman" class="theme-section bg-sma-abu-terang">
    <div class="theme-container">
      <div
        class="grid grid-cols-1 gap-8"
        :class="displaySosmed.length ? 'lg:grid-cols-[minmax(0,1.75fr)_minmax(280px,1fr)]' : ''"
      >
        <div class="min-w-0">
          <div class="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span class="section-kicker">
                <i class="ti ti-speakerphone" aria-hidden="true"></i>
                Informasi Penting
              </span>
              <h2 class="section-title">Pengumuman <span class="text-sma-biru">Terbaru</span></h2>
            </div>
            <router-link to="/pengumuman" class="theme-button-secondary !min-h-10 !px-4 !py-2">
              Semua Pengumuman
              <i class="ti ti-arrow-right" aria-hidden="true"></i>
            </router-link>
          </div>

          <div v-if="displayPengumuman.length" class="flex flex-col gap-3">
            <router-link
              v-for="item in displayPengumuman"
              :key="item.id || item.slug"
              :to="`/pengumuman/${item.slug}`"
              class="peng-item theme-card theme-card-interactive group flex items-start gap-3 p-4 text-inherit no-underline md:gap-4 md:p-5"
            >
              <div
                class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sma-biru/10 text-sma-biru"
              >
                <i v-if="item.icon?.startsWith('ti ')" :class="item.icon" aria-hidden="true"></i>
                <i v-else class="ti ti-speakerphone" aria-hidden="true"></i>
              </div>
              <div class="min-w-0 flex-1">
                <div class="mb-1 flex flex-wrap items-center gap-2">
                  <span
                    v-if="item.kategori"
                    class="rounded-full bg-sma-biru/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-sma-biru"
                  >
                    {{ item.kategori }}
                  </span>
                  <span
                    v-if="item.is_penting"
                    class="rounded-full bg-red-50 px-2.5 py-1 text-[10px] font-bold text-red-700"
                  >
                    Penting
                  </span>
                </div>
                <h3
                  class="text-[13.5px] font-bold leading-snug text-sma-teks transition-colors group-hover:text-sma-biru md:text-sm"
                >
                  {{ item.title }}
                </h3>
                <p class="mt-1 line-clamp-2 text-[11.5px] leading-5 text-sma-teks-abu md:text-xs">
                  {{ stripHtml(item.content || item.desc) }}
                </p>
                <div class="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-sma-biru">
                  <i class="ti ti-calendar-event" aria-hidden="true"></i>
                  {{ item.date_label || item.date_string || item.date || 'Terbaru' }}
                </div>
              </div>
              <i
                class="ti ti-chevron-right mt-1 shrink-0 text-sma-teks-abu transition-transform group-hover:translate-x-0.5 group-hover:text-sma-biru"
                aria-hidden="true"
              ></i>
            </router-link>
          </div>

          <div v-else class="theme-empty">
            <i
              class="ti ti-speakerphone-off mb-3 text-4xl text-sma-teks-abu"
              aria-hidden="true"
            ></i>
            <h3 class="font-bold">Belum ada pengumuman</h3>
            <p class="text-sm text-sma-teks-abu">Pengumuman resmi sekolah akan tampil di sini.</p>
          </div>
        </div>

        <aside v-if="displaySosmed.length" class="theme-card h-fit p-5 md:p-6">
          <div class="mb-5 flex items-center gap-3">
            <span
              class="flex h-10 w-10 items-center justify-center rounded-xl bg-sma-biru/10 text-sma-biru"
            >
              <i class="ti ti-share" aria-hidden="true"></i>
            </span>
            <div>
              <h3 class="text-base font-bold text-sma-biru-tua">Ikuti Kami</h3>
              <p class="text-[11px] text-sma-teks-abu">Kanal informasi resmi sekolah</p>
            </div>
          </div>

          <div class="flex flex-col gap-2">
            <component
              :is="item.url ? 'a' : 'div'"
              v-for="item in displaySosmed"
              :key="item.name"
              :href="item.url || undefined"
              :target="item.url ? '_blank' : undefined"
              :rel="item.url ? 'noopener noreferrer' : undefined"
              class="group flex min-w-0 items-center gap-3 rounded-xl border border-transparent p-2.5 no-underline transition hover:border-sma-abu hover:bg-sma-abu-terang"
            >
              <div
                class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                :class="getSosmedBgClass(item.name)"
              >
                <i v-if="item.icon?.startsWith('ti ')" :class="item.icon" aria-hidden="true"></i>
                <i v-else class="ti ti-world" aria-hidden="true"></i>
              </div>
              <div class="min-w-0 flex-1">
                <div class="flex items-center justify-between gap-2">
                  <div class="truncate text-sm font-bold text-sma-teks group-hover:text-sma-biru">
                    {{ item.name }}
                  </div>
                  <i
                    v-if="item.url"
                    class="ti ti-arrow-up-right text-xs text-sma-teks-abu"
                    aria-hidden="true"
                  ></i>
                </div>
                <div v-if="item.handle" class="truncate text-[11px] text-sma-teks-abu">
                  {{ item.handle }}
                </div>
                <div v-if="item.followers" class="mt-0.5 text-[10px] font-bold text-sma-biru">
                  {{ item.followers }} pengikut
                </div>
              </div>
            </component>
          </div>

          <router-link
            to="/kontak"
            class="mt-5 flex items-center justify-between gap-4 rounded-xl bg-gradient-to-br from-sma-biru to-sma-biru-tua p-4 text-white no-underline transition hover:brightness-110"
          >
            <span>
              <span class="block text-xs font-bold">Butuh bantuan?</span>
              <span class="mt-0.5 block text-[11px] text-white/70">Hubungi admin sekolah</span>
            </span>
            <i class="ti ti-arrow-right" aria-hidden="true"></i>
          </router-link>
        </aside>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  data: {
    type: Array,
    default: () => [],
  },
  sosmed: {
    type: Array,
    default: () => [],
  },
});

const displaySosmed = computed(() => props.sosmed || []);
const displayPengumuman = computed(() => [...(props.data || [])].slice(0, 5));

const getSosmedBgClass = (name = '') => {
  const normalized = name.toLowerCase();
  if (normalized.includes('facebook')) return 'bg-[#1877F2]';
  if (normalized.includes('instagram'))
    return 'bg-gradient-to-tr from-[#f9ce34] via-[#ee2a7b] to-[#6228d7]';
  if (normalized.includes('twitter') || normalized === 'x') return 'bg-black';
  if (normalized.includes('youtube')) return 'bg-[#FF0000]';
  if (normalized.includes('tiktok')) return 'bg-black';
  if (normalized.includes('whatsapp')) return 'bg-[#25D366]';
  return 'bg-sma-biru';
};

const stripHtml = (html) => {
  if (!html) return '';
  return html.replace(/<[^>]*>?/gm, '');
};
</script>
