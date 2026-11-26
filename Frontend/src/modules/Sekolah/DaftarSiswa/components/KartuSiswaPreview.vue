<script setup lang="ts">
import type {
  KartuSiswaBlock,
  KartuSiswaSchool,
  KartuSiswaSide,
  KartuSiswaSideLayout,
  KartuSiswaStudent,
} from '../pengaturanKartuSiswa';
import {
  getKartuSiswaBlockHeight,
  KARTU_SISWA_BLOCKS,
  KARTU_SISWA_HEIGHT,
  KARTU_SISWA_WIDTH,
} from '../pengaturanKartuSiswa';
import { computed } from 'vue';

const props = defineProps<{
  side: KartuSiswaSide;
  layout: KartuSiswaSideLayout;
  school: KartuSiswaSchool | null;
  logoUrl: string;
  backgroundUrl: string | null;
  signatureUrl: string | null;
  stampUrl: string | null;
  qrDataUrl: string;
  content: string;
  publicationText: string;
  signerName: string;
  signerPosition: string;
  student?: KartuSiswaStudent;
  printMode?: boolean;
}>();

const sampleStudent = {
  name: 'Aisyah Putri Nabila',
  nis: '2026001234',
  kelas: 'XII IPA 1',
  birth: 'Banda Aceh, 14 Mei 2010',
  address: 'Jl. Pendidikan No. 12, Banda Aceh',
  photoUrl: null,
};

const sampleContent =
  'Kartu ini merupakan identitas resmi siswa. Gunakan kartu dengan bertanggung jawab dan segera laporkan kepada sekolah apabila kartu ditemukan atau hilang.';

function styleFor(key: string) {
  const block = props.layout.blocks[key];
  if (!block) return {};
  return {
    left: `${block.x}px`,
    top: `${block.y}px`,
    width: `${block.width}px`,
    color: props.layout.textColor,
  };
}

function visible(key: string): boolean {
  return (
    KARTU_SISWA_BLOCKS[props.side].includes(key) && props.layout.blocks[key]?.visible !== false
  );
}

function initial(value: string | null | undefined): string {
  return value?.trim()?.charAt(0)?.toUpperCase() || 'S';
}

const studentData = computed(() => props.student ?? sampleStudent);
const isPrintMode = computed(() => props.printMode === true);
const studentName = computed(() => studentData.value.name?.trim() || '-');
const studentPhotoInitials = computed(() =>
  studentName.value
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || 'S',
);

function blockHeight(key: string): number {
  return getKartuSiswaBlockHeight(key, props.layout.blocks[key]?.width ?? 72);
}

const samplePublicationText = computed(
  () =>
    `${props.school?.kabupaten_kota || 'Kota sekolah'}, ${new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })}`,
);

defineExpose({
  getBlockRect(key: string): KartuSiswaBlock | undefined {
    return props.layout.blocks[key];
  },
});
</script>

<template>
  <section
    class="kartu-siswa-preview relative select-none overflow-hidden rounded-[22px] shadow-lg"
    :style="{
      width: `${KARTU_SISWA_WIDTH}px`,
      height: `${KARTU_SISWA_HEIGHT}px`,
      backgroundColor: backgroundUrl ? 'transparent' : '#ffffff',
    }"
    :aria-label="`Pratinjau kartu siswa sisi ${side}`"
  >
    <img
      v-if="backgroundUrl"
      :src="backgroundUrl"
      alt=""
      class="absolute inset-0 h-full w-full object-cover"
    />
    <div
      v-if="backgroundUrl"
      class="absolute inset-0"
      :class="side === 'depan' ? 'bg-slate-950/10' : 'bg-white/10'"
    />

    <div
      v-if="visible('identitas_sekolah')"
      class="absolute flex items-center gap-3"
      :style="styleFor('identitas_sekolah')"
    >
      <div
        class="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/40 bg-white/90 shadow-sm"
      >
        <img
          v-if="logoUrl"
          :src="logoUrl"
          alt="Logo sekolah"
          class="h-full w-full object-contain p-1"
        />
        <span v-else class="text-lg font-black text-slate-800">
          {{ initial(school?.name) }}
        </span>
      </div>
      <div class="min-w-0">
        <p class="truncate text-[15px] font-black uppercase tracking-wide">
          {{ school?.name || 'Nama Sekolah' }}
        </p>
        <p class="truncate text-[10px] font-medium opacity-80">
          {{ school?.alamat || school?.kabupaten_kota || 'Alamat sekolah' }}
        </p>
      </div>
    </div>

    <div
      v-if="visible('foto')"
      class="absolute aspect-[3/4] overflow-hidden rounded-xl border-4 border-white/80 bg-slate-100 shadow-md"
      :style="styleFor('foto')"
    >
      <div
        class="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-100 to-slate-300"
      >
        <img
          v-if="studentData.photoUrl"
          :src="studentData.photoUrl"
          :alt="`Foto ${studentName}`"
          class="h-full w-full object-cover"
        />
        <span v-else class="text-4xl font-black text-slate-500">
          {{ isPrintMode ? studentPhotoInitials : 'AP' }}
        </span>
      </div>
    </div>

    <div v-if="visible('nama')" class="absolute" :style="styleFor('nama')">
      <p class="text-[10px] font-bold uppercase tracking-[0.2em] opacity-65">Nama siswa</p>
      <p class="truncate text-[19px] font-black">{{ studentName }}</p>
    </div>

    <div v-if="visible('nis')" class="absolute" :style="styleFor('nis')">
      <p class="text-[9px] font-bold uppercase tracking-[0.18em] opacity-65">NIS</p>
      <p class="truncate text-[13px] font-bold">{{ studentData.nis || '-' }}</p>
    </div>

    <div v-if="visible('kelas')" class="absolute" :style="styleFor('kelas')">
      <p class="text-[9px] font-bold uppercase tracking-[0.18em] opacity-65">Kelas</p>
      <p class="truncate text-[13px] font-bold">{{ studentData.kelas || '-' }}</p>
    </div>

    <div v-if="visible('ttl')" class="absolute" :style="styleFor('ttl')">
      <p class="text-[9px] font-bold uppercase tracking-[0.18em] opacity-65">
        Tempat / tanggal lahir
      </p>
      <p class="truncate text-[11px] font-semibold">{{ studentData.birth || '-' }}</p>
    </div>

    <div v-if="visible('alamat')" class="absolute" :style="styleFor('alamat')">
      <p class="text-[9px] font-bold uppercase tracking-[0.18em] opacity-65">Alamat</p>
      <p class="line-clamp-2 text-[11px] font-semibold leading-4">
        {{ studentData.address || '-' }}
      </p>
    </div>

    <div
      v-if="visible('qr')"
      class="absolute aspect-square rounded-xl border-4 border-white bg-white p-1 shadow-md"
      :style="styleFor('qr')"
    >
      <img
        v-if="qrDataUrl"
        :src="qrDataUrl"
        :alt="isPrintMode ? `QR ${studentName}` : 'QR data contoh siswa'"
        class="h-full w-full object-contain"
      />
      <div v-else class="flex h-full w-full items-center justify-center text-[9px] text-slate-400">
        QR contoh
      </div>
    </div>

    <div
      v-if="visible('ketentuan')"
      class="absolute overflow-hidden"
      :style="{ ...styleFor('ketentuan'), height: `${blockHeight('ketentuan')}px` }"
    >
      <p class="mb-2 text-[12px] font-black uppercase tracking-[0.16em]">Ketentuan penggunaan</p>
      <p class="whitespace-pre-wrap text-[11px] font-medium leading-[1.45]">
        {{ content || (isPrintMode ? '-' : sampleContent) }}
      </p>
    </div>

    <div v-if="visible('stempel')" class="absolute" :style="styleFor('stempel')">
      <img
        v-if="stampUrl"
        :src="stampUrl"
        alt="Stempel sekolah"
        class="h-[88px] w-full object-contain"
      />
      <div
        v-else
        class="flex h-[76px] w-full items-center justify-center rounded-full border-2 border-dashed border-current text-[9px] font-bold uppercase opacity-30"
      >
        Stempel
      </div>
    </div>

    <div
      v-if="visible('tanda_tangan')"
      class="absolute text-center"
      :style="styleFor('tanda_tangan')"
    >
      <img
        v-if="signatureUrl"
        :src="signatureUrl"
        alt="Tanda tangan kepala sekolah"
        class="mx-auto h-[66px] w-full object-contain"
      />
      <div v-else class="mx-auto h-[58px] w-full" aria-hidden="true"></div>
      <div class="border-t border-current pt-1">
        <p class="truncate text-[11px] font-black">
          {{ signerName || (isPrintMode ? '-' : 'Nama Kepala Sekolah') }}
        </p>
        <p class="truncate text-[9px] font-semibold opacity-75">
          {{ signerPosition || (isPrintMode ? '-' : 'Kepala Sekolah') }}
        </p>
      </div>
    </div>

    <div v-if="visible('penerbitan')" class="absolute text-right" :style="styleFor('penerbitan')">
      <p class="text-[10px] font-semibold leading-4">
        {{ publicationText || (isPrintMode ? '-' : samplePublicationText) }}
      </p>
      <p v-if="!isPrintMode" class="text-[9px] font-medium opacity-70">Data contoh</p>
    </div>
  </section>
</template>
