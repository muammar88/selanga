<script setup lang="ts">
import Confirmation from '@/components/Modal/Confirmation.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useConfirmation } from '@/composables/useConfirmation';
import { useNotification } from '@/composables/useNotification';
import { pengaturanKartuSiswaService } from '@/service/sekolah/pengaturan_kartu_siswa';
import { useSekolahStore } from '@/stores/sekolahStore';
import { useTabStore } from '@/stores/useTabStore';
import { getSafeErrorDiagnostics } from '@/utils/errorDiagnostics';
import { renderQrDataUrl } from '@/utils/qr-code';
import { getSchoolLogoUrl } from '@/utils/schoolBranding';
import { IconArrowsMove, IconDeviceFloppy, IconPhoto, IconRefresh } from '@tabler/icons-vue';
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import {
  calculateScaledDragDelta,
  clampKartuSiswaBlock,
  createDefaultKartuSiswaLayout,
  getKartuSiswaBlockHeight,
  getKartuSiswaBlockMaxWidth,
  KARTU_SISWA_BLOCK_LABELS,
  KARTU_SISWA_BLOCKS,
  KARTU_SISWA_HEIGHT,
  KARTU_SISWA_WIDTH,
  type KartuSiswaAsset,
  type KartuSiswaBlock,
  type KartuSiswaSide,
  type PengaturanKartuSiswaData,
} from '../pengaturanKartuSiswa';
import KartuSiswaAssetField from './KartuSiswaAssetField.vue';
import KartuSiswaPreview from './KartuSiswaPreview.vue';

const sekolahStore = useSekolahStore();
const tabStore = useTabStore();
const {
  showNotification,
  notificationType,
  notificationMessage,
  displayNotification,
  hideNotification,
} = useNotification();
const {
  showConfirmDialog,
  confirmTitle,
  confirmMessage,
  confirmLabel,
  confirmVariant,
  displayConfirmation,
  confirm,
  cancel,
} = useConfirmation();

const loading = ref(true);
const loadError = ref('');
const saving = ref(false);
const resetting = ref(false);
const activeSide = ref<KartuSiswaSide>('depan');
const selectedBlockKey = ref('identitas_sekolah');
const showGuides = ref(true);
const serverData = ref<PengaturanKartuSiswaData | null>(null);
const baseline = ref('');
const qrDataUrl = ref('');
const requestVersion = ref(0);
const assetRequestVersion = ref(0);
const mutationRequestVersion = ref(0);
let mountedTabPath = tabStore.activeTabPath;
let bypassExternalTabGuard = false;

const layout = reactive(createDefaultKartuSiswaLayout());
const kontenBelakang = ref('');
const teksPenerbitan = ref('');
const namaKepalaSekolah = ref('');
const jabatanKepalaSekolah = ref('Kepala Sekolah');

const localFiles = reactive<Record<KartuSiswaAsset, File | null>>({
  background_depan: null,
  background_belakang: null,
  tanda_tangan: null,
  stempel: null,
});
const removeFlags = reactive<Record<KartuSiswaAsset, boolean>>({
  background_depan: false,
  background_belakang: false,
  tanda_tangan: false,
  stempel: false,
});
const localPreviews = reactive<Record<KartuSiswaAsset, string | null>>({
  background_depan: null,
  background_belakang: null,
  tanda_tangan: null,
  stempel: null,
});
const remotePreviews = reactive<Record<KartuSiswaAsset, string | null>>({
  background_depan: null,
  background_belakang: null,
  tanda_tangan: null,
  stempel: null,
});

const previewFrame = ref<HTMLElement | null>(null);
const previewStage = ref<HTMLElement | null>(null);
const previewScale = ref(1);
let resizeObserver: ResizeObserver | null = null;
let dragState: {
  key: string;
  screenX: number;
  screenY: number;
  initial: KartuSiswaBlock;
} | null = null;

const currentLayout = computed(() => layout[activeSide.value]);
const currentBlockKeys = computed(() => KARTU_SISWA_BLOCKS[activeSide.value]);
const selectedBlock = computed(() => currentLayout.value.blocks[selectedBlockKey.value]);
const selectedMinimumWidth = computed(
  () =>
    ({
      identitas_sekolah: 180,
      foto: 88,
      nama: 140,
      nis: 110,
      kelas: 90,
      ttl: 180,
      alamat: 180,
      qr: 112,
      ketentuan: 220,
      penerbitan: 150,
      tanda_tangan: 100,
      stempel: 72,
    })[selectedBlockKey.value] ?? 72,
);
const selectedBlockHeight = computed(() =>
  selectedBlock.value
    ? getKartuSiswaBlockHeight(selectedBlockKey.value, selectedBlock.value.width)
    : 62,
);
const selectedMaximumWidth = computed(() =>
  Math.min(KARTU_SISWA_WIDTH, getKartuSiswaBlockMaxWidth(selectedBlockKey.value)),
);

interface DraftState {
  layoutJson: string;
  kontenBelakang: string;
  teksPenerbitan: string;
  namaKepalaSekolah: string;
  jabatanKepalaSekolah: string;
  files: Record<KartuSiswaAsset, boolean>;
  removeFlags: Record<KartuSiswaAsset, boolean>;
}

interface SaveSubmission {
  draft: DraftState;
  localFiles: Record<KartuSiswaAsset, File | null>;
  removeFlags: Record<KartuSiswaAsset, boolean>;
}

const school = computed(() => serverData.value?.sekolah ?? null);
const logoUrl = computed(() =>
  getSchoolLogoUrl(school.value?.logo || sekolahStore.pageMeta.logo, ''),
);

function effectiveAsset(key: KartuSiswaAsset): string | null {
  if (localPreviews[key]) return localPreviews[key];
  if (removeFlags[key]) return null;
  return remotePreviews[key];
}

const backgroundFrontUrl = computed(() => effectiveAsset('background_depan'));
const backgroundBackUrl = computed(() => effectiveAsset('background_belakang'));
const signatureUrl = computed(() => effectiveAsset('tanda_tangan'));
const stampUrl = computed(() => effectiveAsset('stempel'));

const assetFields = computed(() => [
  {
    key: 'background_depan' as const,
    id: 'kartu-bg-depan',
    label: 'Latar depan',
    description: 'PNG, JPEG, atau WebP. Rekomendasi 648 × 408 px.',
    preview: backgroundFrontUrl.value,
    canRemove: Boolean(
      !removeFlags.background_depan &&
        (localFiles.background_depan ||
          remotePreviews.background_depan ||
          serverData.value?.assets.background_depan),
    ),
    aspect: 'wide' as const,
  },
  {
    key: 'background_belakang' as const,
    id: 'kartu-bg-belakang',
    label: 'Latar belakang',
    description: 'PNG, JPEG, atau WebP. Rasio gambar dipertahankan.',
    preview: backgroundBackUrl.value,
    canRemove: Boolean(
      !removeFlags.background_belakang &&
        (localFiles.background_belakang ||
          remotePreviews.background_belakang ||
          serverData.value?.assets.background_belakang),
    ),
    aspect: 'wide' as const,
  },
  {
    key: 'tanda_tangan' as const,
    id: 'kartu-ttd',
    label: 'Tanda tangan kepala sekolah',
    description: 'Gunakan PNG transparan agar hasil rapi.',
    preview: signatureUrl.value,
    canRemove: Boolean(
      !removeFlags.tanda_tangan &&
        (localFiles.tanda_tangan ||
          remotePreviews.tanda_tangan ||
          serverData.value?.assets.tanda_tangan),
    ),
    aspect: 'signature' as const,
  },
  {
    key: 'stempel' as const,
    id: 'kartu-stempel',
    label: 'Stempel sekolah',
    description: 'Gunakan PNG transparan, maksimal 2 MB.',
    preview: stampUrl.value,
    canRemove: Boolean(
      !removeFlags.stempel &&
        (localFiles.stempel || remotePreviews.stempel || serverData.value?.assets.stempel),
    ),
    aspect: 'signature' as const,
  },
]);

function captureDraft(): DraftState {
  return {
    layoutJson: JSON.stringify(layout),
    kontenBelakang: kontenBelakang.value,
    teksPenerbitan: teksPenerbitan.value,
    namaKepalaSekolah: namaKepalaSekolah.value,
    jabatanKepalaSekolah: jabatanKepalaSekolah.value,
    files: Object.fromEntries(
      (Object.keys(localFiles) as KartuSiswaAsset[]).map((key) => [key, Boolean(localFiles[key])]),
    ) as Record<KartuSiswaAsset, boolean>,
    removeFlags: { ...removeFlags },
  };
}

function snapshot(): string {
  return JSON.stringify(captureDraft());
}

function serverSnapshot(data: PengaturanKartuSiswaData): string {
  return JSON.stringify({
    layoutJson: JSON.stringify(data.layout_config),
    kontenBelakang: data.konten_belakang ?? '',
    teksPenerbitan: data.teks_penerbitan ?? '',
    namaKepalaSekolah: data.nama_kepala_sekolah ?? '',
    jabatanKepalaSekolah: data.jabatan_kepala_sekolah || 'Kepala Sekolah',
    files: {
      background_depan: false,
      background_belakang: false,
      tanda_tangan: false,
      stempel: false,
    },
    removeFlags: {
      background_depan: false,
      background_belakang: false,
      tanda_tangan: false,
      stempel: false,
    },
  });
}

const hasUnsavedChanges = computed(
  () => Boolean(serverData.value) && snapshot() !== baseline.value,
);

function copyLayout(value: PengaturanKartuSiswaData['layout_config']) {
  layout.version = 1;
  layout.depan.textColor = value?.depan?.textColor || '#FFFFFF';
  layout.belakang.textColor = value?.belakang?.textColor || '#0F2155';
  for (const side of ['depan', 'belakang'] as const) {
    for (const key of KARTU_SISWA_BLOCKS[side]) {
      layout[side].blocks[key] = {
        ...layout[side].blocks[key],
        ...(value?.[side]?.blocks?.[key] ?? {}),
      };
    }
  }
}

function revokeLocalPreviews() {
  for (const key of Object.keys(localPreviews) as KartuSiswaAsset[]) {
    if (localPreviews[key]) URL.revokeObjectURL(localPreviews[key]!);
    localPreviews[key] = null;
  }
}

function revokeRemotePreviews() {
  for (const key of Object.keys(remotePreviews) as KartuSiswaAsset[]) {
    if (remotePreviews[key]) URL.revokeObjectURL(remotePreviews[key]!);
    remotePreviews[key] = null;
  }
}

async function loadAssetPreviews(data: PengaturanKartuSiswaData) {
  const currentVersion = ++assetRequestVersion.value;
  revokeRemotePreviews();
  const pending = (Object.keys(data.assets) as KartuSiswaAsset[])
    .filter((key) => data.assets[key])
    .map(async (key) => {
      try {
        const blob = await pengaturanKartuSiswaService.getAsset(key);
        return { key, url: URL.createObjectURL(blob) };
      } catch {
        return { key, url: null };
      }
    });
  const assets = await Promise.all(pending);
  if (currentVersion !== assetRequestVersion.value) {
    for (const asset of assets) {
      if (asset.url) URL.revokeObjectURL(asset.url);
    }
    return;
  }
  for (const asset of assets) {
    remotePreviews[asset.key] = asset.url;
  }
}

function applyServerData(data: PengaturanKartuSiswaData) {
  serverData.value = data;
  copyLayout(data.layout_config);
  kontenBelakang.value = data.konten_belakang ?? '';
  teksPenerbitan.value = data.teks_penerbitan ?? '';
  namaKepalaSekolah.value = data.nama_kepala_sekolah ?? '';
  jabatanKepalaSekolah.value = data.jabatan_kepala_sekolah || 'Kepala Sekolah';
  for (const key of Object.keys(localFiles) as KartuSiswaAsset[]) {
    localFiles[key] = null;
    removeFlags[key] = false;
  }
  revokeLocalPreviews();
  baseline.value = serverSnapshot(data);
  void loadAssetPreviews(data);
}

function applySaveResponse(data: PengaturanKartuSiswaData, submission: SaveSubmission) {
  const current = captureDraft();
  serverData.value = data;

  if (current.layoutJson === submission.draft.layoutJson) {
    copyLayout(data.layout_config);
  }
  if (current.kontenBelakang === submission.draft.kontenBelakang) {
    kontenBelakang.value = data.konten_belakang ?? '';
  }
  if (current.teksPenerbitan === submission.draft.teksPenerbitan) {
    teksPenerbitan.value = data.teks_penerbitan ?? '';
  }
  if (current.namaKepalaSekolah === submission.draft.namaKepalaSekolah) {
    namaKepalaSekolah.value = data.nama_kepala_sekolah ?? '';
  }
  if (current.jabatanKepalaSekolah === submission.draft.jabatanKepalaSekolah) {
    jabatanKepalaSekolah.value = data.jabatan_kepala_sekolah || 'Kepala Sekolah';
  }

  for (const key of Object.keys(localFiles) as KartuSiswaAsset[]) {
    const fileUnchanged = localFiles[key] === submission.localFiles[key];
    const removeUnchanged = removeFlags[key] === submission.removeFlags[key];

    if (fileUnchanged && localFiles[key]) {
      if (localPreviews[key]) URL.revokeObjectURL(localPreviews[key]!);
      localFiles[key] = null;
      localPreviews[key] = null;
    }
    if (removeUnchanged) removeFlags[key] = false;
  }

  baseline.value = serverSnapshot(data);
  void loadAssetPreviews(data);
}

async function loadData() {
  const currentVersion = ++requestVersion.value;
  loading.value = true;
  loadError.value = '';
  try {
    const response = await pengaturanKartuSiswaService.get();
    if (currentVersion !== requestVersion.value) return;
    if (!response?.data) throw new Error('Respons pengaturan kartu siswa tidak lengkap.');
    applyServerData(response.data as PengaturanKartuSiswaData);
  } catch (error) {
    if (currentVersion !== requestVersion.value) return;
    loadError.value =
      'Pengaturan kartu siswa belum dapat dimuat. Data siswa tetap dapat digunakan.';
    console.error('Gagal memuat pengaturan kartu siswa:', getSafeErrorDiagnostics(error));
  } finally {
    if (currentVersion === requestVersion.value) loading.value = false;
  }
}

function updateScale() {
  const width = previewFrame.value?.clientWidth ?? 0;
  previewScale.value = width > 0 ? Math.min(1, width / KARTU_SISWA_WIDTH) : 1;
}

function setSide(side: KartuSiswaSide) {
  activeSide.value = side;
  selectedBlockKey.value = KARTU_SISWA_BLOCKS[side][0] || '';
}

function blockStyle(key: string) {
  const value = currentLayout.value.blocks[key];
  if (!value) return {};
  const height = getKartuSiswaBlockHeight(key, value.width);
  return {
    left: `${value.x}px`,
    top: `${value.y}px`,
    width: `${value.width}px`,
    height: `${height}px`,
  };
}

function startDrag(event: PointerEvent, key: string) {
  if (event.button !== 0 || currentLayout.value.blocks[key]?.visible === false) return;
  event.preventDefault();
  selectedBlockKey.value = key;
  dragState = {
    key,
    screenX: event.clientX,
    screenY: event.clientY,
    initial: { ...currentLayout.value.blocks[key]! },
  };
  window.addEventListener('pointermove', moveDrag);
  window.addEventListener('pointerup', stopDrag);
  window.addEventListener('pointercancel', stopDrag);
}

function moveDrag(event: PointerEvent) {
  if (!dragState) return;
  event.preventDefault();
  const renderedWidth = previewStage.value?.getBoundingClientRect().width ?? KARTU_SISWA_WIDTH;
  const dx = calculateScaledDragDelta(event.clientX - dragState.screenX, renderedWidth);
  const dy = calculateScaledDragDelta(event.clientY - dragState.screenY, renderedWidth);
  const next = clampKartuSiswaBlock(
    {
      ...dragState.initial,
      x: dragState.initial.x + dx,
      y: dragState.initial.y + dy,
    },
    dragState.key,
  );
  currentLayout.value.blocks[dragState.key] = next;
}

function stopDrag() {
  dragState = null;
  window.removeEventListener('pointermove', moveDrag);
  window.removeEventListener('pointerup', stopDrag);
  window.removeEventListener('pointercancel', stopDrag);
}

function clampSelectedCoordinate(field: 'x' | 'y' | 'width') {
  if (!selectedBlock.value) return;
  currentLayout.value.blocks[selectedBlockKey.value] = clampKartuSiswaBlock(
    selectedBlock.value,
    selectedBlockKey.value,
  );
  if (field === 'width') {
    const block = currentLayout.value.blocks[selectedBlockKey.value]!;
    block.x = Math.min(block.x, KARTU_SISWA_WIDTH - block.width);
  }
}

function pickAsset(key: KartuSiswaAsset, event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
    displayNotification('Gunakan gambar PNG, JPEG, atau WebP.', 'error');
    return;
  }
  if (file.size > 2 * 1024 * 1024) {
    displayNotification('Ukuran gambar maksimal 2 MB.', 'error');
    return;
  }
  if (localPreviews[key]) URL.revokeObjectURL(localPreviews[key]!);
  localFiles[key] = file;
  localPreviews[key] = URL.createObjectURL(file);
  removeFlags[key] = false;
}

function removeAsset(key: KartuSiswaAsset) {
  if (localPreviews[key]) URL.revokeObjectURL(localPreviews[key]!);
  localFiles[key] = null;
  localPreviews[key] = null;
  removeFlags[key] = true;
}

function buildPayload() {
  const formData = new FormData();
  formData.append('layout_config', JSON.stringify(layout));
  formData.append('konten_belakang', kontenBelakang.value);
  formData.append('teks_penerbitan', teksPenerbitan.value);
  formData.append('nama_kepala_sekolah', namaKepalaSekolah.value);
  formData.append('jabatan_kepala_sekolah', jabatanKepalaSekolah.value);
  for (const key of Object.keys(localFiles) as KartuSiswaAsset[]) {
    if (localFiles[key]) {
      formData.append(key, localFiles[key]!);
    } else if (removeFlags[key]) {
      formData.append(`hapus_${key}`, 'true');
    }
  }
  return formData;
}

function getApiErrorMessage(error: unknown, fallback: string): string {
  const message = (
    error as {
      response?: { data?: { message?: string | string[] } };
    }
  )?.response?.data?.message;
  if (Array.isArray(message)) return message[0] || fallback;
  return typeof message === 'string' && message ? message : fallback;
}

async function save() {
  if (saving.value || !serverData.value) return;
  saving.value = true;
  const currentVersion = ++mutationRequestVersion.value;
  const submission: SaveSubmission = {
    draft: captureDraft(),
    localFiles: { ...localFiles },
    removeFlags: { ...removeFlags },
  };
  try {
    const response = await pengaturanKartuSiswaService.update(buildPayload());
    if (currentVersion !== mutationRequestVersion.value) return;
    if (!response?.data) throw new Error('Respons penyimpanan tidak lengkap.');
    applySaveResponse(response.data as PengaturanKartuSiswaData, submission);
    if (hasUnsavedChanges.value) {
      displayNotification(
        'Pengaturan sebelumnya tersimpan. Perubahan terbaru masih belum disimpan.',
        'warning',
      );
    } else {
      displayNotification('Pengaturan kartu siswa berhasil disimpan.', 'success');
    }
  } catch (error) {
    if (currentVersion !== mutationRequestVersion.value) return;
    console.error('Gagal menyimpan pengaturan kartu siswa:', getSafeErrorDiagnostics(error));
    displayNotification(
      getApiErrorMessage(error, 'Gagal menyimpan pengaturan kartu siswa.'),
      'error',
    );
  } finally {
    if (currentVersion === mutationRequestVersion.value) saving.value = false;
  }
}

async function resetToDefault() {
  if (resetting.value) return;
  resetting.value = true;
  const currentVersion = ++mutationRequestVersion.value;
  try {
    const response = await pengaturanKartuSiswaService.reset();
    if (currentVersion !== mutationRequestVersion.value) return;
    if (!response?.data) throw new Error('Respons reset tidak lengkap.');
    applyServerData(response.data as PengaturanKartuSiswaData);
    setSide('depan');
    displayNotification('Pengaturan kartu siswa dikembalikan ke bawaan.', 'success');
  } catch (error) {
    if (currentVersion !== mutationRequestVersion.value) return;
    console.error('Gagal mereset pengaturan kartu siswa:', getSafeErrorDiagnostics(error));
    displayNotification(
      getApiErrorMessage(error, 'Gagal mereset pengaturan kartu siswa.'),
      'error',
    );
  } finally {
    if (currentVersion === mutationRequestVersion.value) resetting.value = false;
  }
}

function requestReset() {
  displayConfirmation(
    'Kembalikan Kartu ke Bawaan',
    'Semua latar, tanda tangan, stempel, konten, dan posisi komponen akan dihapus. Data siswa dan identitas umum sekolah tidak berubah.',
    resetToDefault,
    'Kembalikan ke Bawaan',
    'danger',
  );
}

function handleBeforeUnload(event: BeforeUnloadEvent) {
  if (!hasUnsavedChanges.value) return;
  event.preventDefault();
  event.returnValue = '';
}

watch(
  () => tabStore.activeTabPath,
  (nextPath) => {
    if (!nextPath || nextPath === mountedTabPath) return;
    if (!hasUnsavedChanges.value || bypassExternalTabGuard) {
      mountedTabPath = nextPath;
      return;
    }

    tabStore.setActiveTab(mountedTabPath);
    displayConfirmation(
      'Perubahan Belum Disimpan',
      'Perubahan pengaturan kartu siswa akan hilang jika Anda meninggalkan halaman ini. Lanjutkan?',
      () => {
        bypassExternalTabGuard = true;
        tabStore.setActiveTab(nextPath);
      },
      'Tinggalkan Halaman',
      'danger',
    );
  },
  { flush: 'sync' },
);

function observePreview() {
  resizeObserver?.disconnect();
  resizeObserver = null;
  const frame = previewFrame.value;
  if (!frame) return;

  updateScale();
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(updateScale);
    resizeObserver.observe(frame);
  }
}

watch(
  previewFrame,
  async () => {
    await nextTick();
    observePreview();
  },
  { flush: 'post' },
);

onMounted(async () => {
  void renderQrDataUrl('selanga:student:v1:DATA-CONTOH-BUKAN-TOKEN').then((url) => {
    qrDataUrl.value = url;
  });
  await loadData();
  window.addEventListener('beforeunload', handleBeforeUnload);
});

onBeforeUnmount(() => {
  requestVersion.value++;
  assetRequestVersion.value++;
  mutationRequestVersion.value++;
  stopDrag();
  resizeObserver?.disconnect();
  revokeLocalPreviews();
  revokeRemotePreviews();
  window.removeEventListener('beforeunload', handleBeforeUnload);
});

defineExpose({
  hasUnsavedChanges,
  discardChanges() {
    if (serverData.value) applyServerData(serverData.value);
  },
});
</script>

<template>
  <section class="space-y-5">
    <div
      class="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900"
    >
      <div>
        <p class="text-[11px] font-black uppercase tracking-[0.2em] school-theme-accent">
          Template sekolah
        </p>
        <h2 class="mt-1 text-xl font-black text-gray-900 dark:text-white">
          Pengaturan Kartu Siswa
        </h2>
        <p class="mt-1 max-w-2xl text-xs leading-5 text-gray-500 dark:text-gray-400">
          Atur latar, komponen, warna teks, dan penandatangan. Pratinjau selalu memakai data contoh
          dan tidak menerbitkan token QR siswa nyata.
        </p>
      </div>
      <span
        class="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200"
      >
        Data contoh
      </span>
    </div>

    <div
      v-if="loading"
      class="flex min-h-64 items-center justify-center rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900"
      role="status"
    >
      <span class="flex items-center gap-3 text-sm font-semibold text-gray-500">
        <span
          class="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-slate-800"
        />
        Memuat pengaturan kartu siswa...
      </span>
    </div>

    <div
      v-else-if="loadError"
      class="rounded-2xl border border-rose-200 bg-rose-50 p-5 dark:border-rose-900 dark:bg-rose-950/30"
      role="alert"
    >
      <p class="text-sm font-bold text-rose-800 dark:text-rose-200">{{ loadError }}</p>
      <button
        type="button"
        class="mt-4 rounded-xl bg-rose-700 px-4 py-2 text-sm font-bold text-white hover:bg-rose-800"
        @click="loadData"
      >
        Coba Lagi
      </button>
    </div>

    <template v-else-if="serverData">
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <KartuSiswaAssetField
          v-for="field in assetFields"
          :key="field.key"
          :id="field.id"
          :label="field.label"
          :description="field.description"
          :preview="field.preview"
          :can-remove="field.canRemove"
          :aspect="field.aspect"
          :disabled="saving || resetting"
          @pick="pickAsset(field.key, $event)"
          @remove="removeAsset(field.key)"
        />
      </div>

      <div class="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div
          class="min-w-0 rounded-2xl border border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-950/60 xl:col-span-8"
        >
          <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div class="inline-flex rounded-xl bg-gray-200 p-1 dark:bg-gray-800" role="group">
              <button
                v-for="sideOption in ['depan', 'belakang'] as const"
                :id="`kartu-side-${sideOption}`"
                :key="sideOption"
                type="button"
                class="rounded-lg px-3 py-1.5 text-xs font-bold capitalize transition"
                :class="
                  activeSide === sideOption
                    ? 'bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-white'
                    : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
                "
                :aria-pressed="activeSide === sideOption"
                @click="setSide(sideOption)"
              >
                Sisi {{ sideOption }}
              </button>
            </div>
            <label
              class="inline-flex items-center gap-2 text-[11px] font-semibold text-gray-600 dark:text-gray-300"
            >
              <input v-model="showGuides" type="checkbox" class="rounded border-gray-300" />
              Garis bantu komponen
            </label>
          </div>

          <div
            ref="previewFrame"
            class="w-full overflow-hidden"
            :style="{ height: `${KARTU_SISWA_HEIGHT * previewScale}px` }"
          >
            <div
              ref="previewStage"
              class="relative touch-none"
              :style="{
                width: `${KARTU_SISWA_WIDTH}px`,
                height: `${KARTU_SISWA_HEIGHT}px`,
                transform: `scale(${previewScale})`,
                transformOrigin: 'top left',
              }"
            >
              <KartuSiswaPreview
                :side="activeSide"
                :layout="currentLayout"
                :school="school"
                :logo-url="logoUrl"
                :background-url="activeSide === 'depan' ? backgroundFrontUrl : backgroundBackUrl"
                :signature-url="signatureUrl"
                :stamp-url="stampUrl"
                :qr-data-url="qrDataUrl"
                :content="kontenBelakang"
                :publication-text="teksPenerbitan"
                :signer-name="namaKepalaSekolah"
                :signer-position="jabatanKepalaSekolah"
              />
              <template v-if="showGuides">
                <button
                  v-for="key in currentBlockKeys"
                  v-show="currentLayout.blocks[key]?.visible !== false"
                  :key="key"
                  type="button"
                  class="absolute cursor-move rounded-lg border-2 bg-transparent text-left transition"
                  :class="
                    selectedBlockKey === key
                      ? 'z-30 border-amber-400 ring-2 ring-amber-300/60'
                      : 'z-20 border-white/70 hover:border-amber-300'
                  "
                  :style="blockStyle(key)"
                  :aria-label="`Pilih dan geser ${KARTU_SISWA_BLOCK_LABELS[key]}`"
                  :aria-pressed="selectedBlockKey === key"
                  @pointerdown="startDrag($event, key)"
                >
                  <span
                    class="pointer-events-none absolute -top-5 left-0 whitespace-nowrap rounded bg-gray-900/90 px-1.5 py-0.5 text-[9px] font-bold text-white"
                  >
                    {{ KARTU_SISWA_BLOCK_LABELS[key] }}
                  </span>
                </button>
              </template>
            </div>
          </div>
          <p class="mt-3 flex items-center gap-1.5 text-[11px] text-gray-500 dark:text-gray-400">
            <IconArrowsMove size="14" aria-hidden="true" />
            Geser komponen pada pratinjau atau gunakan input posisi untuk keyboard/touch.
          </p>
        </div>

        <aside
          class="space-y-4 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 xl:col-span-4"
        >
          <div>
            <label
              :for="`warna-${activeSide}`"
              class="mb-1.5 block text-xs font-bold text-gray-700 dark:text-gray-200"
            >
              Warna teks sisi {{ activeSide }}
            </label>
            <div class="flex items-center gap-3">
              <input
                :id="`warna-${activeSide}`"
                v-model="currentLayout.textColor"
                type="color"
                class="h-10 w-14 cursor-pointer rounded-lg border border-gray-300 bg-white p-1"
              />
              <span class="font-mono text-xs font-semibold text-gray-600 dark:text-gray-300">
                {{ currentLayout.textColor }}
              </span>
            </div>
          </div>

          <fieldset>
            <legend class="mb-2 text-xs font-bold text-gray-700 dark:text-gray-200">
              Komponen sisi {{ activeSide }}
            </legend>
            <div class="space-y-1.5">
              <div
                v-for="key in currentBlockKeys"
                :key="key"
                class="flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition"
                :class="
                  selectedBlockKey === key
                    ? 'border-slate-400 bg-slate-50 text-slate-900 dark:border-slate-500 dark:bg-slate-800 dark:text-white'
                    : 'border-gray-200 text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800'
                "
              >
                <button
                  type="button"
                  class="min-w-0 flex-1 text-left font-semibold"
                  @click="selectedBlockKey = key"
                >
                  {{ KARTU_SISWA_BLOCK_LABELS[key] }}
                </button>
                <input
                  v-model="currentLayout.blocks[key]!.visible"
                  type="checkbox"
                  class="h-4 w-4 rounded border-gray-300"
                  :aria-label="`Tampilkan ${KARTU_SISWA_BLOCK_LABELS[key]}`"
                />
              </div>
            </div>
          </fieldset>

          <div v-if="selectedBlock" class="border-t border-gray-200 pt-3 dark:border-gray-700">
            <p class="mb-2 text-[11px] font-bold text-gray-700 dark:text-gray-200">
              {{ KARTU_SISWA_BLOCK_LABELS[selectedBlockKey] }}
            </p>
            <div class="grid grid-cols-3 gap-2">
              <label class="text-[10px] font-semibold text-gray-500">
                X
                <input
                  v-model.number="selectedBlock.x"
                  type="number"
                  min="0"
                  :max="KARTU_SISWA_WIDTH - selectedBlock.width"
                  class="mt-1 w-full rounded-lg border border-gray-300 px-2 py-1.5 text-xs text-gray-800 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                  @change="clampSelectedCoordinate('x')"
                />
              </label>
              <label class="text-[10px] font-semibold text-gray-500">
                Y
                <input
                  v-model.number="selectedBlock.y"
                  type="number"
                  min="0"
                  :max="KARTU_SISWA_HEIGHT - selectedBlockHeight"
                  class="mt-1 w-full rounded-lg border border-gray-300 px-2 py-1.5 text-xs text-gray-800 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                  @change="clampSelectedCoordinate('y')"
                />
              </label>
              <label class="text-[10px] font-semibold text-gray-500">
                Lebar
                <input
                  v-model.number="selectedBlock.width"
                  type="number"
                  :min="selectedMinimumWidth"
                  :max="selectedMaximumWidth"
                  class="mt-1 w-full rounded-lg border border-gray-300 px-2 py-1.5 text-xs text-gray-800 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
                  @change="clampSelectedCoordinate('width')"
                />
              </label>
            </div>
          </div>
        </aside>
      </div>

      <div
        class="grid grid-cols-1 gap-4 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 lg:grid-cols-2"
      >
        <label class="text-xs font-bold text-gray-700 dark:text-gray-200 lg:col-span-2">
          Teks tempat/tanggal penerbitan
          <input
            v-model="teksPenerbitan"
            type="text"
            maxlength="160"
            placeholder="Contoh: Banda Aceh, 25 November 2026"
            class="mt-1.5 w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm font-medium text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
          />
        </label>
        <label class="text-xs font-bold text-gray-700 dark:text-gray-200">
          Nama kepala sekolah
          <input
            v-model="namaKepalaSekolah"
            type="text"
            maxlength="120"
            placeholder="Nama penandatangan"
            class="mt-1.5 w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm font-medium text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
          />
        </label>
        <label class="text-xs font-bold text-gray-700 dark:text-gray-200">
          Jabatan penandatangan
          <input
            v-model="jabatanKepalaSekolah"
            type="text"
            maxlength="120"
            placeholder="Kepala Sekolah"
            class="mt-1.5 w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm font-medium text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
          />
        </label>
      </div>

      <label
        class="block rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
      >
        <span class="text-xs font-bold text-gray-700 dark:text-gray-200">
          Konten belakang kartu
        </span>
        <span class="mt-1 block text-[11px] text-gray-500 dark:text-gray-400">
          Teks biasa. Baris baru dipertahankan dan HTML tidak dieksekusi.
        </span>
        <textarea
          v-model="kontenBelakang"
          maxlength="6000"
          rows="7"
          placeholder="Tulis ketentuan penggunaan kartu siswa..."
          class="mt-2 w-full resize-y rounded-xl border border-gray-300 px-3 py-2.5 text-sm leading-6 text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
        />
        <span class="mt-1 block text-right text-[10px] text-gray-400">
          {{ kontenBelakang.length }}/6000
        </span>
      </label>

      <div
        class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
      >
        <div class="flex items-center gap-2 text-[11px] font-semibold text-gray-500">
          <IconPhoto size="16" aria-hidden="true" />
          Pratinjau menggunakan data contoh.
        </div>
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-xl border border-gray-300 px-4 py-2.5 text-xs font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-800"
            :disabled="saving || resetting"
            @click="requestReset"
          >
            <IconRefresh size="16" aria-hidden="true" />
            {{ resetting ? 'Mereset...' : 'Kembalikan ke Bawaan' }}
          </button>
          <button
            type="button"
            class="school-theme-primary-action inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-50"
            :disabled="saving || resetting || !hasUnsavedChanges"
            @click="save"
          >
            <IconDeviceFloppy size="16" aria-hidden="true" />
            {{ saving ? 'Menyimpan...' : 'Simpan Pengaturan' }}
          </button>
        </div>
      </div>
    </template>

    <Notification
      :show-notification="showNotification"
      :notification-type="notificationType"
      :notification-message="notificationMessage"
      @close="hideNotification"
    />
    <Confirmation
      :show-confirm-dialog="showConfirmDialog"
      :confirm-title="confirmTitle"
      :confirm-message="confirmMessage"
    >
      <button
        type="button"
        class="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700"
        @click="cancel"
      >
        Batal
      </button>
      <button
        type="button"
        class="rounded-lg px-4 py-2 text-sm font-semibold text-white"
        :class="confirmVariant === 'danger' ? 'bg-rose-700' : 'school-theme-primary-action'"
        @click="confirm"
      >
        {{ confirmLabel }}
      </button>
    </Confirmation>
  </section>
</template>
