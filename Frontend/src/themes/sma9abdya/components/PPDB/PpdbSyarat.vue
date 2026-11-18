<template>
  <section id="syarat" class="py-16 md:py-[72px] bg-white">
    <div class="max-w-[1200px] mx-auto px-4 md:px-6">
      <div class="text-center mb-10">
        <span
          class="flex items-center justify-center gap-1.5 text-[11px] font-bold tracking-[2px] uppercase text-sma-biru-muda mb-2"
        >
          <IconFile class="w-3.5 h-3.5" /> Dokumen
        </span>
        <h2 class="font-bold text-sma-teks" style="font-size: clamp(22px, 3vw, 32px)">
          Persyaratan <span class="text-sma-biru">Pendaftaran</span>
        </h2>
        <p class="text-sma-teks-abu text-sm leading-relaxed mt-2 max-w-lg mx-auto">
          Siapkan dokumen-dokumen berikut sebelum melakukan pendaftaran online.
        </p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
        <!-- Dokumen Wajib -->
        <div
          class="bg-white border-2 border-sma-abu rounded-2xl p-6 hover:border-sma-biru-muda hover:shadow-card transition-all flex flex-col h-full"
        >
          <h3 class="font-bold text-[15px] text-sma-biru-tua mb-5 flex items-center gap-2.5">
            <IconCertificate class="text-[18px] text-sma-biru shrink-0" />
            Dokumen Wajib Semua Jalur
          </h3>
          <ul v-if="syaratUmum.length > 0" class="space-y-3 flex-1">
            <li
              v-for="s in syaratUmum"
              :key="s"
              class="flex items-start gap-3 text-[13px] text-sma-teks-abu leading-relaxed"
            >
              <IconCircleCheck class="text-sma-biru text-[15px] mt-0.5 shrink-0" />
              {{ s }}
            </li>
          </ul>
          <div v-else class="flex-1 flex items-center justify-center py-4">
            <p class="text-[13px] text-sma-teks-abu/60 italic text-center">
              Dokumen Wajib Semua Jalur Tidak Ditemukan
            </p>
          </div>
        </div>

        <!-- Dokumen Tambahan -->
        <div
          v-for="jalur in jalurDenganSyarat"
          :key="jalur.id"
          class="bg-gray-50 border-2 border-gray-200/50 rounded-2xl p-6 hover:border-gray-400 hover:shadow-card transition-all flex flex-col h-full"
          :class="{
            '!bg-orange-50 !border-sma-aksen/30 hover:!border-sma-aksen': jalur.name
              .toLowerCase()
              .includes('prestasi'),
            '!bg-yellow-50 !border-yellow-300/50 hover:!border-yellow-400': jalur.name
              .toLowerCase()
              .includes('afirmasi'),
            '!bg-blue-50 !border-blue-200/50 hover:!border-blue-400': jalur.name
              .toLowerCase()
              .includes('zonasi'),
          }"
        >
          <h3
            class="font-bold text-[15px] mb-4 flex items-center gap-2.5"
            :class="{
              'text-sma-aksen': jalur.name.toLowerCase().includes('prestasi'),
              'text-yellow-700': jalur.name.toLowerCase().includes('afirmasi'),
              'text-blue-700': jalur.name.toLowerCase().includes('zonasi'),
              'text-gray-700':
                !jalur.name.toLowerCase().includes('prestasi') &&
                !jalur.name.toLowerCase().includes('afirmasi') &&
                !jalur.name.toLowerCase().includes('zonasi'),
            }"
          >
            <span class="text-[18px]">{{ jalur.icon || '📌' }}</span>
            Tambahan Jalur {{ jalur.name }}
          </h3>
          <ul class="space-y-3 flex-1">
            <li
              v-for="s in jalur.syarat"
              :key="s.id"
              class="flex items-start gap-3 text-[13px] text-sma-teks-abu leading-relaxed"
            >
              <IconCircleCheck
                class="text-[15px] mt-0.5 shrink-0"
                :class="{
                  'text-sma-aksen': jalur.name.toLowerCase().includes('prestasi'),
                  'text-yellow-600': jalur.name.toLowerCase().includes('afirmasi'),
                  'text-blue-600': jalur.name.toLowerCase().includes('zonasi'),
                  'text-gray-600':
                    !jalur.name.toLowerCase().includes('prestasi') &&
                    !jalur.name.toLowerCase().includes('afirmasi') &&
                    !jalur.name.toLowerCase().includes('zonasi'),
                }"
              />
              {{ s.description }}
            </li>
          </ul>
        </div>
      </div>

      <!-- Download box -->
      <div
        v-if="ppdbData?.syarat_pdf"
        class="mt-8 bg-sma-abu-terang rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-5"
      >
        <div class="flex items-center gap-4">
          <div
            class="w-12 h-12 rounded-xl bg-sma-biru/10 flex items-center justify-center shrink-0"
          >
            <IconDownload class="text-sma-biru text-2xl" />
          </div>
          <div>
            <div class="font-bold text-sm text-sma-teks">Unduh Checklist Dokumen</div>
            <div class="text-[12px] text-sma-teks-abu mt-0.5">
              PDF panduan lengkap persyaratan pendaftaran PPDB
            </div>
          </div>
        </div>
        <button
          @click="downloadPdf(syaratPdfUrl)"
          class="inline-flex items-center gap-2 font-semibold text-sm px-5 py-2.5 rounded-xl no-underline transition-all whitespace-nowrap cursor-pointer border-none"
          style="
            background: linear-gradient(90deg, #1a7abf, #3aaee0);
            color: white;
            box-shadow: 0 3px 12px rgba(26, 122, 191, 0.3);
          "
        >
          <IconFileDownload class="w-5 h-5" /> Unduh PDF
        </button>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed } from 'vue';
import { usePpdbData } from './usePpdbData';
import { API_URL } from '@/config/config';
import {
  IconCertificate,
  IconCircleCheck,
  IconDownload,
  IconFileDownload,
  IconFile,
} from '@tabler/icons-vue';

const { ppdbData } = usePpdbData();

const syaratUmum = computed(() => {
  if (!ppdbData.value) return [];
  return ppdbData.value.ppdbSyaratUmum?.map((s) => s.description) || [];
});

const jalurDenganSyarat = computed(() => {
  if (!ppdbData.value || !ppdbData.value.ppdbJalur) return [];
  // Mengambil semua jalur yang memiliki dokumen tambahan (syarat array tidak kosong)
  return ppdbData.value.ppdbJalur.filter((j) => j.syarat && j.syarat.length > 0);
});

const downloadPdf = async (url) => {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = url.split('/').pop() || 'Syarat_PPDB.pdf';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
  } catch (error) {
    console.error('Download failed:', error);
  }
};

const syaratPdfUrl = computed(() => {
  const path = ppdbData.value?.syarat_pdf;
  if (!path) return '';
  if (/^https?:\/\//.test(path)) return path;
  return `${API_URL}${path.startsWith('/') ? '' : '/'}${path}`;
});
</script>
