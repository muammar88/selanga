<script setup lang="ts">
import type {
  KartuSiswaSide,
  KartuSiswaStudent,
  PengaturanKartuSiswaData,
} from '../pengaturanKartuSiswa';
import { computed } from 'vue';
import KartuSiswaPreview from './KartuSiswaPreview.vue';
import {
  KARTU_SISWA_PRINT_SCALE,
  paginateKartuSiswa,
  type KartuSiswaPrintAssets,
} from '../printKartuSiswa';

const props = defineProps<{
  students: KartuSiswaStudent[];
  templateData: PengaturanKartuSiswaData;
  side: KartuSiswaSide;
  assets: KartuSiswaPrintAssets;
  qrByStudentId: Record<number, string>;
}>();

const pages = computed(() => paginateKartuSiswa(props.students));
const layout = computed(() => props.templateData.layout_config[props.side]);
</script>

<template>
  <div class="kartu-siswa-print-pages" data-print-pages>
    <section
      v-for="(page, pageIndex) in pages"
      :key="pageIndex"
      class="kartu-siswa-print-page"
      :aria-label="`Halaman cetak ${pageIndex + 1}`"
    >
      <article
        v-for="student in page"
        :key="student.id"
        class="kartu-siswa-print-slot"
      >
        <div
          class="kartu-siswa-print-canvas"
          :style="{ transform: `scale(${KARTU_SISWA_PRINT_SCALE})` }"
        >
          <KartuSiswaPreview
            :side="side"
            :layout="layout"
            :school="templateData.sekolah"
            :logo-url="templateData.sekolah.logo ? assets.logo || '' : ''"
            :background-url="
              side === 'depan'
                ? assets.background_depan
                : assets.background_belakang
            "
            :signature-url="assets.tanda_tangan"
            :stamp-url="assets.stempel"
            :qr-data-url="qrByStudentId[student.id ?? 0] || ''"
            :content="templateData.konten_belakang"
            :publication-text="templateData.teks_penerbitan"
            :signer-name="templateData.nama_kepala_sekolah"
            :signer-position="templateData.jabatan_kepala_sekolah"
            :student="student"
            print-mode
          />
        </div>
      </article>
    </section>
  </div>
</template>

<style scoped>
.kartu-siswa-print-pages {
  display: flex;
  width: max-content;
  flex-direction: column;
  gap: 16px;
  background: #e5e7eb;
}

.kartu-siswa-print-page {
  box-sizing: border-box;
  display: grid;
  width: 210mm;
  height: 297mm;
  flex: none;
  grid-template-columns: repeat(2, 85.6mm);
  grid-auto-rows: 53.9mm;
  justify-content: center;
  gap: 4mm;
  overflow: hidden;
  padding: 10mm;
  background: #ffffff;
}

.kartu-siswa-print-slot {
  width: 85.6mm;
  height: 53.9mm;
  overflow: hidden;
  break-inside: avoid;
  page-break-inside: avoid;
}

.kartu-siswa-print-canvas {
  width: 648px;
  height: 408px;
  transform-origin: top left;
}

:deep(.kartu-siswa-preview) {
  border-radius: 0;
  box-shadow: none;
}

@media print {
  .kartu-siswa-print-pages {
    gap: 0;
    background: #ffffff;
  }

  .kartu-siswa-print-page {
    break-inside: avoid;
    page-break-inside: avoid;
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }

  .kartu-siswa-print-page + .kartu-siswa-print-page {
    break-before: page;
    page-break-before: always;
  }
}
</style>
