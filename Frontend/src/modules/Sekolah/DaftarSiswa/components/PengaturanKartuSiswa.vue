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
  contrastRatioWithWhite,
  createDefaultKartuSiswaLayout,
  DEFAULT_KARTU_SISWA_DARK_TEXT,
  getKartuSiswaBlockHeight,
  getKartuSiswaBlockMaxWidth,
  KARTU_SISWA_BLOCK_LABELS,
  KARTU_SISWA_BLOCKS,
  KARTU_SISWA_HEIGHT,
  KARTU_SISWA_WIDTH,
  MINIMUM_TEXT_CONTRAST,
  readableTextColorOnWhite,
  type KartuSiswaAsset,
  type KartuSiswaAssetStatus,
  type KartuSiswaBlock,
  type KartuSiswaSide,
  type PengaturanKartuSiswaData,
} from '../pengaturanKartuSiswa';
import KartuSiswaAssetField from './KartuSiswaAssetField.vue';
import KartuSiswaPreview from './KartuSiswaPreview.vue';

const ASSET_KEYS: readonly KartuSiswaAsset[] = [
  'background_depan',
  'background_belakang',
  'tanda_tangan',
  'stempel',
];

defineProps<{
  embedded?: boolean;
}>();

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
let guardConfirmationPending = false;
let releaseNavigationGuard: (() => void) | null = null;
let beforeUnloadListenerAttached = false;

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
const assetStatuses = reactive<Record<KartuSiswaAsset, KartuSiswaAssetStatus>>({
  background_depan: 'empty',
  background_belakang: 'empty',
  tanda_tangan: 'empty',
  stempel: 'empty',
});
const assetErrors = reactive<Record<KartuSiswaAsset, string>>({
  background_depan: '',
  background_belakang: '',
  tanda_tangan: '',
  stempel: '',
});
const assetRequestIds = reactive<Record<KartuSiswaAsset, number>>({
  background_depan: 0,
  background_belakang: 0,
  tanda_tangan: 0,
  stempel: 0,
});
const assetWarningSource = ref<'load' | 'save'>('load');
const contrastNotice = ref('');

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
    canRetry: Boolean(
      serverData.value?.assets.background_depan &&
        !localFiles.background_depan &&
        !removeFlags.background_depan,
    ),
    removeLabel: 'Hapus background depan',
    status: assetStatuses.background_depan,
    errorMessage: assetErrors.background_depan,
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
    canRetry: Boolean(
      serverData.value?.assets.background_belakang &&
        !localFiles.background_belakang &&
        !removeFlags.background_belakang,
    ),
    removeLabel: 'Hapus background belakang',
    status: assetStatuses.background_belakang,
    errorMessage: assetErrors.background_belakang,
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
    canRetry: Boolean(
      serverData.value?.assets.tanda_tangan &&
        !localFiles.tanda_tangan &&
        !removeFlags.tanda_tangan,
    ),
    removeLabel: 'Hapus tanda tangan kepala sekolah',
    status: assetStatuses.tanda_tangan,
    errorMessage: assetErrors.tanda_tangan,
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
    canRetry: Boolean(
      serverData.value?.assets.stempel && !localFiles.stempel && !removeFlags.stempel,
    ),
    removeLabel: 'Hapus stempel sekolah',
    status: assetStatuses.stempel,
    errorMessage: assetErrors.stempel,
    aspect: 'signature' as const,
  },
]);

const failedAssetFields = computed(() =>
  assetFields.value.filter((field) => field.status === 'error'),
);
const failedAssetLabels = computed(() => failedAssetFields.value.map((field) => field.label));
const assetPreviewWarning = computed(() => {
  if (failedAssetLabels.value.length === 0) return '';
  return assetWarningSource.value === 'save'
    ? 'Pengaturan tersimpan, tetapi beberapa gambar belum dapat dimuat. Coba muat ulang gambar yang gagal.'
    : 'Beberapa gambar kartu siswa belum dapat dimuat. Pratinjau kartu belum lengkap.';
});
function hasBackgroundAsset(side: KartuSiswaSide): boolean {
  const assetKey: KartuSiswaAsset =
    side === 'depan' ? 'background_depan' : 'background_belakang';
  return Boolean(
    localFiles[assetKey] ||
      (!removeFlags[assetKey] && serverData.value?.assets[assetKey]),
  );
}
const lowContrastSides = computed<KartuSiswaSide[]>(() =>
  (['depan', 'belakang'] as const).filter((side) => {
    return (
      !hasBackgroundAsset(side) &&
      contrastRatioWithWhite(layout[side].textColor) < MINIMUM_TEXT_CONTRAST
    );
  }),
);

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
  layout.depan.textColor = value?.depan?.textColor || DEFAULT_KARTU_SISWA_DARK_TEXT;
  layout.belakang.textColor =
    value?.belakang?.textColor || DEFAULT_KARTU_SISWA_DARK_TEXT;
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
  for (const key of ASSET_KEYS) {
    if (localPreviews[key]) URL.revokeObjectURL(localPreviews[key]!);
    localPreviews[key] = null;
  }
}

function revokeRemotePreview(key: KartuSiswaAsset) {
  if (remotePreviews[key]) URL.revokeObjectURL(remotePreviews[key]!);
  remotePreviews[key] = null;
}

function revokeRemotePreviews() {
  for (const key of ASSET_KEYS) revokeRemotePreview(key);
}

function clearAssetError(key: KartuSiswaAsset) {
  assetErrors[key] = '';
}

function canLoadRemoteAsset(key: KartuSiswaAsset): boolean {
  return Boolean(serverData.value?.assets[key] && !localFiles[key] && !removeFlags[key]);
}

async function validatePreviewUrl(url: string) {
  const image = new Image();
  image.src = url;
  if (typeof image.decode === 'function') {
    await image.decode();
    return;
  }
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error('Gambar tidak dapat dibaca.'));
  });
}

async function loadAssetPreview(key: KartuSiswaAsset, batchVersion: number): Promise<boolean> {
  const requestId = ++assetRequestIds[key];
  const isCurrentRequest = () =>
    batchVersion === assetRequestVersion.value &&
    requestId === assetRequestIds[key] &&
    canLoadRemoteAsset(key);

  assetStatuses[key] = 'loading';
  clearAssetError(key);

  try {
    const blob = await pengaturanKartuSiswaService.getAsset(key);
    if (!isCurrentRequest()) return false;

    const url = URL.createObjectURL(blob);
    try {
      await validatePreviewUrl(url);
    } catch {
      URL.revokeObjectURL(url);
      if (isCurrentRequest()) {
        assetStatuses[key] = 'error';
        assetErrors[key] = 'Gambar tidak dapat dibaca. Coba lagi atau pilih gambar pengganti.';
      }
      return false;
    }

    if (!isCurrentRequest()) {
      URL.revokeObjectURL(url);
      return false;
    }

    remotePreviews[key] = url;
    assetStatuses[key] = 'ready';
    return true;
  } catch {
    if (isCurrentRequest()) {
      assetStatuses[key] = 'error';
      assetErrors[key] = 'Gambar gagal dimuat. Periksa koneksi lalu coba lagi.';
    }
    return false;
  }
}

interface AssetPreviewLoadResult {
  current: boolean;
  failedKeys: KartuSiswaAsset[];
}

async function loadAssetPreviews(
  data: PengaturanKartuSiswaData,
  source: 'load' | 'save' = 'load',
): Promise<AssetPreviewLoadResult> {
  const currentVersion = ++assetRequestVersion.value;
  assetWarningSource.value = source;
  revokeRemotePreviews();

  for (const key of ASSET_KEYS) {
    assetRequestIds[key] += 1;
    clearAssetError(key);
    if (localFiles[key]) {
      assetStatuses[key] = 'ready';
    } else if (removeFlags[key] || !data.assets[key]) {
      assetStatuses[key] = 'empty';
    } else {
      assetStatuses[key] = 'loading';
    }
  }

  const pendingKeys = ASSET_KEYS.filter(
    (key) => data.assets[key] && !localFiles[key] && !removeFlags[key],
  );
  await Promise.all(pendingKeys.map((key) => loadAssetPreview(key, currentVersion)));

  if (currentVersion !== assetRequestVersion.value) {
    return { current: false, failedKeys: [] };
  }

  return {
    current: true,
    failedKeys: pendingKeys.filter((key) => assetStatuses[key] === 'error'),
  };
}

function applyServerData(data: PengaturanKartuSiswaData) {
  serverData.value = data;
  copyLayout(data.layout_config);
  kontenBelakang.value = data.konten_belakang ?? '';
  teksPenerbitan.value = data.teks_penerbitan ?? '';
  namaKepalaSekolah.value = data.nama_kepala_sekolah ?? '';
  jabatanKepalaSekolah.value = data.jabatan_kepala_sekolah || 'Kepala Sekolah';
  for (const key of ASSET_KEYS) {
    localFiles[key] = null;
    removeFlags[key] = false;
  }
  revokeLocalPreviews();
  contrastNotice.value = '';
  baseline.value = serverSnapshot(data);
  void loadAssetPreviews(data);
}

async function applySaveResponse(
  data: PengaturanKartuSiswaData,
  submission: SaveSubmission,
): Promise<AssetPreviewLoadResult> {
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

  for (const key of ASSET_KEYS) {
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
  return loadAssetPreviews(data, 'save');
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
  const requestId = ++assetRequestIds[key];
  const batchVersion = assetRequestVersion.value;
  if (localPreviews[key]) URL.revokeObjectURL(localPreviews[key]!);
  revokeRemotePreview(key);
  localFiles[key] = file;
  localPreviews[key] = URL.createObjectURL(file);
  removeFlags[key] = false;
  assetStatuses[key] = 'loading';
  clearAssetError(key);

  const previewUrl = localPreviews[key]!;
  void validatePreviewUrl(previewUrl)
    .then(() => {
      if (
        requestId === assetRequestIds[key] &&
        batchVersion === assetRequestVersion.value &&
        localPreviews[key] === previewUrl
      ) {
        assetStatuses[key] = 'ready';
      }
    })
    .catch(() => {
      if (
        requestId !== assetRequestIds[key] ||
        batchVersion !== assetRequestVersion.value ||
        localPreviews[key] !== previewUrl
      ) {
        return;
      }
      URL.revokeObjectURL(previewUrl);
      localPreviews[key] = null;
      if (localFiles[key] === file) localFiles[key] = null;
      assetStatuses[key] = 'error';
      assetErrors[key] = 'Gambar lokal tidak dapat dibaca. Pilih gambar lain.';
    });
}

function removeAsset(key: KartuSiswaAsset) {
  assetRequestIds[key] += 1;
  if (localPreviews[key]) URL.revokeObjectURL(localPreviews[key]!);
  revokeRemotePreview(key);
  localFiles[key] = null;
  localPreviews[key] = null;
  removeFlags[key] = true;
  assetStatuses[key] = 'empty';
  clearAssetError(key);

  const side =
    key === 'background_depan'
      ? 'depan'
      : key === 'background_belakang'
        ? 'belakang'
        : null;
  if (!side) return;

  const previousColor = layout[side].textColor;
  layout[side].textColor = readableTextColorOnWhite(previousColor);
  if (layout[side].textColor !== previousColor.toUpperCase()) {
    contrastNotice.value = `Background ${side} dihapus pada draft. Warna teks ${side} disesuaikan menjadi ${layout[side].textColor} agar tetap terbaca di dasar putih.`;
  } else {
    contrastNotice.value = `Background ${side} dihapus pada draft. Sisi ini memakai dasar putih polos setelah disimpan.`;
  }
}

function fixTextContrast(side: KartuSiswaSide) {
  layout[side].textColor = DEFAULT_KARTU_SISWA_DARK_TEXT;
  contrastNotice.value = `Warna teks ${side} diubah menjadi ${DEFAULT_KARTU_SISWA_DARK_TEXT} pada draft. Simpan pengaturan untuk menerapkannya.`;
}

function retryAsset(key: KartuSiswaAsset) {
  if (assetStatuses[key] === 'loading' || !canLoadRemoteAsset(key)) return;
  void loadAssetPreview(key, assetRequestVersion.value);
}

function handleAssetPreviewError(key: KartuSiswaAsset, url: string) {
  if (effectiveAsset(key) !== url) return;
  assetRequestIds[key] += 1;

  if (localPreviews[key] === url) {
    URL.revokeObjectURL(url);
    localPreviews[key] = null;
    localFiles[key] = null;
    assetErrors[key] = 'Gambar lokal tidak dapat dibaca. Pilih gambar lain.';
  } else if (remotePreviews[key] === url) {
    revokeRemotePreview(key);
    assetErrors[key] = 'Gambar tidak dapat dibaca. Coba lagi atau pilih gambar pengganti.';
  }
  assetStatuses[key] = 'error';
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
    const previewResult = await applySaveResponse(
      response.data as PengaturanKartuSiswaData,
      submission,
    );
    if (currentVersion !== mutationRequestVersion.value) return;

    if (previewResult.failedKeys.length > 0) {
      const message = [
        'Pengaturan tersimpan, tetapi beberapa gambar belum dapat dimuat. Coba muat ulang gambar yang gagal.',
        hasUnsavedChanges.value ? 'Perubahan terbaru masih belum disimpan.' : '',
      ]
        .filter(Boolean)
        .join(' ');
      displayNotification(message, 'warning');
    } else if (hasUnsavedChanges.value) {
      displayNotification(
        'Pengaturan sebelumnya tersimpan. Perubahan terbaru masih belum disimpan.',
        'warning',
      );
    } else {
      contrastNotice.value = '';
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

function handleNavigationGuard(commit: () => void): boolean {
  if (!hasUnsavedChanges.value) {
    commit();
    return true;
  }
  if (guardConfirmationPending) return false;

  guardConfirmationPending = true;
  displayConfirmation(
    'Perubahan Belum Disimpan',
    'Perubahan pengaturan kartu siswa akan hilang jika Anda meninggalkan halaman ini. Lanjutkan?',
    () => {
      guardConfirmationPending = false;
      commit();
    },
    'Tinggalkan Halaman',
    'danger',
  );
  return false;
}

watch(showConfirmDialog, (visible) => {
  if (!visible) guardConfirmationPending = false;
});

function installNavigationGuard() {
  releaseNavigationGuard?.();
  releaseNavigationGuard = tabStore.registerNavigationGuard(handleNavigationGuard);
}

function uninstallNavigationGuard() {
  releaseNavigationGuard?.();
  releaseNavigationGuard = null;
}

function handleBeforeUnload(event: BeforeUnloadEvent) {
  if (!hasUnsavedChanges.value) return;
  event.preventDefault();
  event.returnValue = '';
}

function installBeforeUnloadListener() {
  if (beforeUnloadListenerAttached) return;
  window.addEventListener('beforeunload', handleBeforeUnload);
  beforeUnloadListenerAttached = true;
}

function uninstallBeforeUnloadListener() {
  if (!beforeUnloadListenerAttached) return;
  window.removeEventListener('beforeunload', handleBeforeUnload);
  beforeUnloadListenerAttached = false;
}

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
  installNavigationGuard();
  installBeforeUnloadListener();
  void renderQrDataUrl('selanga:student:v1:DATA-CONTOH-BUKAN-TOKEN').then((url) => {
    qrDataUrl.value = url;
  });
  await loadData();
});

onBeforeUnmount(() => {
  requestVersion.value++;
  assetRequestVersion.value++;
  mutationRequestVersion.value++;
  stopDrag();
  resizeObserver?.disconnect();
  revokeLocalPreviews();
  revokeRemotePreviews();
  uninstallNavigationGuard();
  uninstallBeforeUnloadListener();
});

defineExpose({
  hasUnsavedChanges,
  discardChanges() {
    if (serverData.value) applyServerData(serverData.value);
  },
});
</script>

<template>
  <section class="space-y-6 sm:space-y-8" :class="{ 'px-4 py-6 sm:px-8': !embedded }">
    <div
      class="flex flex-wrap items-start justify-between gap-5 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6"
    >
      <div class="min-w-0">
        <p class="text-[11px] font-black uppercase tracking-[0.2em] school-theme-accent">
          Template sekolah
        </p>
        <h2 class="mt-1.5 text-xl font-black text-gray-900 dark:text-white sm:text-2xl">
          Pengaturan Kartu Siswa
        </h2>
        <p class="mt-2 max-w-2xl text-sm leading-6 text-gray-500 dark:text-gray-400">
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
      class="flex min-h-64 items-center justify-center rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:p-6"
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
      class="rounded-2xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-900 dark:bg-rose-950/30 sm:p-6"
      role="alert"
    >
      <p class="text-sm font-bold text-rose-800 dark:text-rose-200">{{ loadError }}</p>
      <button
        type="button"
        class="mt-4 rounded-xl bg-rose-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-rose-800"
        @click="loadData"
      >
        Coba Lagi
      </button>
    </div>

    <template v-else-if="serverData">
      <div
        v-if="assetPreviewWarning"
        class="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950 shadow-sm dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100 sm:p-5"
        role="alert"
      >
        <p class="text-sm font-bold">{{ assetPreviewWarning }}</p>
        <p class="mt-1 text-xs leading-5">
          Aset terdampak: <span class="font-semibold">{{ failedAssetLabels.join(', ') }}</span
          >. Gunakan tombol “Coba lagi” pada aset terkait.
        </p>
      </div>

      <div class="grid grid-cols-1 gap-6 md:grid-cols-2">
        <KartuSiswaAssetField
          v-for="field in assetFields"
          :key="field.key"
          :id="field.id"
          :label="field.label"
          :description="field.description"
          :preview="field.preview"
          :can-remove="field.canRemove"
          :remove-label="field.removeLabel"
          :can-retry="field.canRetry"
          :aspect="field.aspect"
          :disabled="saving || resetting"
          :status="field.status"
          :error-message="field.errorMessage"
          @pick="pickAsset(field.key, $event)"
          @remove="removeAsset(field.key)"
          @retry="retryAsset(field.key)"
          @preview-error="handleAssetPreviewError(field.key, $event)"
        />
      </div>

      <div
        class="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-xs leading-5 text-sky-900 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-100 sm:p-5"
      >
        Tanpa gambar background, kedua sisi kartu memakai dasar putih polos
        <span class="font-mono font-bold">#ffffff</span> pada editor, snapshot, dan hasil cetak.
        Penghapusan background hanya mengubah sisi terkait dan baru permanen setelah Simpan.
      </div>

      <div
        v-if="contrastNotice"
        class="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100 sm:p-5"
        role="status"
      >
        {{ contrastNotice }}
      </div>

      <div
        v-if="lowContrastSides.length > 0"
        class="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950 shadow-sm dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100 sm:p-5"
        role="alert"
      >
        <p class="text-sm font-bold">Warna teks belum memenuhi kontras 4,5:1 di dasar putih.</p>
        <p class="mt-1 text-xs leading-5">
          Desain tersimpan tidak diubah otomatis. Gunakan tindakan koreksi berikut agar perubahan
          masuk ke draft:
        </p>
        <div class="mt-3 flex flex-wrap gap-2">
          <button
            v-for="side in lowContrastSides"
            :key="side"
            type="button"
            class="rounded-xl border border-amber-400 bg-white px-3 py-2 text-xs font-bold text-amber-900 transition hover:bg-amber-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-700 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100 dark:hover:bg-amber-900"
            @click="fixTextContrast(side)"
          >
            Gunakan teks gelap {{ side }}
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:gap-8">
        <div
          class="min-w-0 rounded-2xl border border-gray-200 bg-gray-50 p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950/60 sm:p-6 xl:col-span-8"
        >
          <div class="mb-5 flex flex-wrap items-center justify-between gap-4 sm:mb-6">
            <div class="inline-flex rounded-xl bg-gray-200 p-1 dark:bg-gray-800" role="group">
              <button
                v-for="sideOption in ['depan', 'belakang'] as const"
                :id="`kartu-side-${sideOption}`"
                :key="sideOption"
                type="button"
                class="rounded-lg px-4 py-2 text-sm font-bold capitalize transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700"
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
              class="inline-flex items-center gap-2 text-xs font-semibold text-gray-600 dark:text-gray-300"
            >
              <input v-model="showGuides" type="checkbox" class="h-4 w-4 rounded border-gray-300" />
              Garis bantu komponen
            </label>
          </div>

          <div
            ref="previewFrame"
            class="w-full overflow-hidden"
            :style="{ height: `${KARTU_SISWA_HEIGHT * previewScale}px` }"
          >
            <div
              class="relative mx-auto"
              :style="{
                width: `${KARTU_SISWA_WIDTH * previewScale}px`,
                height: `${KARTU_SISWA_HEIGHT * previewScale}px`,
              }"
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
          </div>
          <p
            class="mt-4 flex items-start gap-2 text-xs leading-5 text-gray-500 dark:text-gray-400 sm:mt-5"
          >
            <IconArrowsMove size="14" aria-hidden="true" />
            Geser komponen pada pratinjau atau gunakan input posisi untuk keyboard/touch.
          </p>
        </div>

        <aside
          class="min-w-0 space-y-5 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:space-y-6 sm:p-6 xl:col-span-4"
        >
          <div>
            <label
              :for="`warna-${activeSide}`"
              class="mb-2 block text-sm font-bold text-gray-700 dark:text-gray-200"
            >
              Warna teks sisi {{ activeSide }}
            </label>
            <div class="flex items-center gap-3">
              <input
                :id="`warna-${activeSide}`"
                v-model="currentLayout.textColor"
                type="color"
                class="h-11 w-16 cursor-pointer rounded-xl border border-gray-300 bg-white p-1"
              />
              <span class="font-mono text-sm font-semibold text-gray-600 dark:text-gray-300">
                {{ currentLayout.textColor }}
              </span>
            </div>
          </div>

          <fieldset>
            <legend class="mb-3 text-sm font-bold text-gray-700 dark:text-gray-200">
              Komponen sisi {{ activeSide }}
            </legend>
            <div class="space-y-2">
              <div
                v-for="key in currentBlockKeys"
                :key="key"
                class="flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition sm:px-4 sm:py-3"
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

          <div v-if="selectedBlock" class="border-t border-gray-200 pt-5 dark:border-gray-700">
            <p class="mb-3 text-xs font-bold text-gray-700 dark:text-gray-200">
              {{ KARTU_SISWA_BLOCK_LABELS[selectedBlockKey] }}
            </p>
            <div class="grid grid-cols-3 gap-3">
              <label class="text-xs font-semibold text-gray-600 dark:text-gray-300">
                X
                <input
                  v-model.number="selectedBlock.x"
                  type="number"
                  min="0"
                  :max="KARTU_SISWA_WIDTH - selectedBlock.width"
                  class="mt-1.5 w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm text-gray-800 transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:focus:ring-slate-700"
                  @change="clampSelectedCoordinate('x')"
                />
              </label>
              <label class="text-xs font-semibold text-gray-600 dark:text-gray-300">
                Y
                <input
                  v-model.number="selectedBlock.y"
                  type="number"
                  min="0"
                  :max="KARTU_SISWA_HEIGHT - selectedBlockHeight"
                  class="mt-1.5 w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm text-gray-800 transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:focus:ring-slate-700"
                  @change="clampSelectedCoordinate('y')"
                />
              </label>
              <label class="text-xs font-semibold text-gray-600 dark:text-gray-300">
                Lebar
                <input
                  v-model.number="selectedBlock.width"
                  type="number"
                  :min="selectedMinimumWidth"
                  :max="selectedMaximumWidth"
                  class="mt-1.5 w-full rounded-xl border border-gray-300 px-3 py-2.5 text-sm text-gray-800 transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:focus:ring-slate-700"
                  @change="clampSelectedCoordinate('width')"
                />
              </label>
            </div>
          </div>
        </aside>
      </div>

      <div
        class="grid grid-cols-1 gap-5 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:gap-6 sm:p-6 lg:grid-cols-2"
      >
        <label class="text-sm font-bold text-gray-700 dark:text-gray-200 lg:col-span-2">
          Teks tempat/tanggal penerbitan
          <input
            v-model="teksPenerbitan"
            type="text"
            maxlength="160"
            placeholder="Contoh: Banda Aceh, 25 November 2026"
            class="mt-2 w-full rounded-xl border border-gray-300 px-4 py-3 text-sm font-medium text-gray-900 transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:focus:ring-slate-700"
          />
        </label>
        <label class="text-sm font-bold text-gray-700 dark:text-gray-200">
          Nama kepala sekolah
          <input
            v-model="namaKepalaSekolah"
            type="text"
            maxlength="120"
            placeholder="Nama penandatangan"
            class="mt-2 w-full rounded-xl border border-gray-300 px-4 py-3 text-sm font-medium text-gray-900 transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:focus:ring-slate-700"
          />
        </label>
        <label class="text-sm font-bold text-gray-700 dark:text-gray-200">
          Jabatan penandatangan
          <input
            v-model="jabatanKepalaSekolah"
            type="text"
            maxlength="120"
            placeholder="Kepala Sekolah"
            class="mt-2 w-full rounded-xl border border-gray-300 px-4 py-3 text-sm font-medium text-gray-900 transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:focus:ring-slate-700"
          />
        </label>
      </div>

      <label
        class="block rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6"
      >
        <span class="text-sm font-bold text-gray-700 dark:text-gray-200">
          Konten belakang kartu
        </span>
        <span class="mt-1.5 block text-xs leading-5 text-gray-500 dark:text-gray-400">
          Teks biasa. Baris baru dipertahankan dan HTML tidak dieksekusi.
        </span>
        <textarea
          v-model="kontenBelakang"
          maxlength="6000"
          rows="7"
          placeholder="Tulis ketentuan penggunaan kartu siswa..."
          class="mt-3 w-full resize-y rounded-xl border border-gray-300 px-4 py-3 text-sm leading-6 text-gray-900 transition focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200 dark:border-gray-600 dark:bg-gray-800 dark:text-white dark:focus:ring-slate-700"
        />
        <span class="mt-2 block text-right text-xs text-gray-400">
          {{ kontenBelakang.length }}/6000
        </span>
      </label>

      <div
        class="flex flex-col gap-5 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:flex-row sm:items-center sm:justify-between sm:p-6"
      >
        <div class="flex items-center gap-2 text-xs font-semibold leading-5 text-gray-500">
          <IconPhoto size="16" aria-hidden="true" />
          Pratinjau menggunakan data contoh.
        </div>
        <div class="grid w-full grid-cols-1 gap-3 sm:flex sm:w-auto sm:flex-wrap">
          <button
            type="button"
            class="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-300 px-5 py-3 text-sm font-bold text-gray-700 transition hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700 disabled:opacity-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-800"
            :disabled="saving || resetting"
            @click="requestReset"
          >
            <IconRefresh size="16" aria-hidden="true" />
            {{ resetting ? 'Mereset...' : 'Kembalikan ke Bawaan' }}
          </button>
          <button
            type="button"
            class="school-theme-primary-action inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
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
