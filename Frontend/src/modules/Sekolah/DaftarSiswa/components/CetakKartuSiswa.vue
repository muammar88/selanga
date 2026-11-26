<script setup lang="ts">
import { resolveApiMediaUrl } from '@/config/config';
import Pagination from '@/components/Pagination/Pagination.vue';
import { daftarKelasService } from '@/service/sekolah/daftar_kelas';
import { pengaturanKartuSiswaService } from '@/service/sekolah/pengaturan_kartu_siswa';
import { siswaService, type SiswaPrintData } from '@/service/sekolah/siswa';
import { getSafeErrorDiagnostics } from '@/utils/errorDiagnostics';
import { renderQrDataUrl } from '@/utils/qr-code';
import { getSchoolLogoUrl } from '@/utils/schoolBranding';
import {
  IconAlertTriangle,
  IconCards,
  IconChecks,
  IconCircleMinus,
  IconPrinter,
  IconRefresh,
  IconSearch,
} from '@tabler/icons-vue';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type {
  KartuSiswaAsset,
  KartuSiswaSide,
  KartuSiswaStudent,
  PengaturanKartuSiswaData,
} from '../pengaturanKartuSiswa';
import {
  formatTanggalLahir,
  loadKartuSiswaPrintDataInBatches,
  type KartuSiswaPrintAssets,
} from '../printKartuSiswa';
import KartuSiswaPrintPages from './KartuSiswaPrintPages.vue';

const LIST_BATCH_SIZE = 100;
const A4_WIDTH_PX = (210 * 96) / 25.4;
const PRINT_IMAGE_TIMEOUT_MS = 5000;

interface SiswaListRow {
  id: number;
  name: string;
  nis: string | null;
  photo: string | null;
  level: number;
  status: string;
  kelas_id: number | null;
  kelas: string | null;
}

interface KelasOption {
  id: number;
  name: string | null;
  level: number | null;
}

interface PrintSnapshot {
  side: KartuSiswaSide;
  students: KartuSiswaStudent[];
  templateData: PengaturanKartuSiswaData;
  assets: KartuSiswaPrintAssets;
  qrByStudentId: Record<number, string>;
}

type KelasFilter = 'all' | 'unassigned' | number;

const rows = ref<SiswaListRow[]>([]);
const kelasOptions = ref<KelasOption[]>([]);
const searchQuery = ref('');
const kelasFilter = ref<KelasFilter>('all');
const currentPage = ref(1);
const totalRow = ref(0);
const perPage = 10;
const loading = ref(false);
const listError = ref('');
const kelasError = ref('');
const selectingAll = ref(false);
const selectionError = ref('');
const selectionResetNotice = ref('');
const selectedIds = ref<number[]>([]);
const side = ref<KartuSiswaSide>('depan');
const preparing = ref(false);
const prepareError = ref('');
const snapshot = ref<PrintSnapshot | null>(null);
const previewReady = ref(false);
const printing = ref(false);
const printError = ref('');
const previewViewport = ref<HTMLElement | null>(null);
const printPagesRef = ref<HTMLElement | null>(null);
const previewScale = ref(1);
const previewScaledHeight = ref(0);

let listRequestVersion = 0;
let kelasRequestVersion = 0;
let selectAllRequestVersion = 0;
let prepareRequestVersion = 0;
let filterTimer: ReturnType<typeof setTimeout> | null = null;
let previewResizeObserver: ResizeObserver | null = null;
let activePrintFrame: HTMLIFrameElement | null = null;
let printCleanupTimer: ReturnType<typeof setTimeout> | null = null;

const totalPages = computed(() => Math.max(1, Math.ceil(totalRow.value / perPage)));
const selectedSet = computed(() => new Set(selectedIds.value));
const selectedCount = computed(() => selectedIds.value.length);
const pageIds = computed(() => rows.value.map((row) => row.id));
const selectedOnPage = computed(
  () => pageIds.value.filter((id) => selectedSet.value.has(id)).length,
);
const allOnPageSelected = computed(
  () => pageIds.value.length > 0 && selectedOnPage.value === pageIds.value.length,
);
const pagePartiallySelected = computed(
  () => selectedOnPage.value > 0 && !allOnPageSelected.value,
);
const pageCount = computed(() =>
  snapshot.value ? Math.ceil(snapshot.value.students.length / 8) : 0,
);
const isBusy = computed(() => preparing.value || selectingAll.value || printing.value);
const selectionLocked = computed(() => isBusy.value || loading.value);
const canSelectAllFiltered = computed(
  () => totalRow.value > 0 && selectedCount.value !== totalRow.value && !selectionLocked.value,
);
const canPrepare = computed(
  () => selectedCount.value > 0 && totalRow.value > 0 && !selectionLocked.value,
);
const canPrint = computed(
  () =>
    Boolean(snapshot.value) &&
    previewReady.value &&
    snapshot.value?.students.length === selectedCount.value &&
    !selectionLocked.value,
);

function kelasParam(): number | null | undefined {
  if (kelasFilter.value === 'all') return undefined;
  if (kelasFilter.value === 'unassigned') return null;
  return kelasFilter.value;
}

function apiErrorMessage(error: unknown, fallback: string) {
  const message = (
    error as {
      response?: { data?: { message?: string | string[] } };
    }
  )?.response?.data?.message;
  return Array.isArray(message) ? message[0] : message || fallback;
}

function revokeAssets(assets: KartuSiswaPrintAssets | null | undefined) {
  if (!assets) return;
  const values = [
    assets.background_depan,
    assets.background_belakang,
    assets.tanda_tangan,
    assets.stempel,
    assets.logo,
  ];
  for (const value of values) {
    if (value?.startsWith('blob:')) URL.revokeObjectURL(value);
  }
}

function cleanupSnapshot() {
  revokeAssets(snapshot.value?.assets);
  snapshot.value = null;
  previewReady.value = false;
}

function invalidatePreparedSnapshot() {
  prepareRequestVersion += 1;
  prepareError.value = '';
  printError.value = '';
  cleanupSnapshot();
}

async function loadKelas() {
  const requestVersion = ++kelasRequestVersion;
  kelasError.value = '';
  try {
    const response = await daftarKelasService.getOptions();
    if (requestVersion !== kelasRequestVersion) return;
    kelasOptions.value = (response.data ?? []) as KelasOption[];
  } catch (error) {
    if (requestVersion !== kelasRequestVersion) return;
    kelasError.value = 'Daftar kelas belum dapat dimuat.';
    console.error('Gagal memuat kelas cetak kartu:', getSafeErrorDiagnostics(error));
  }
}

async function loadStudents() {
  const requestVersion = ++listRequestVersion;
  loading.value = true;
  listError.value = '';
  try {
    const response = await siswaService.getAll(
      searchQuery.value.trim(),
      perPage,
      currentPage.value,
      kelasParam(),
    );
    if (requestVersion !== listRequestVersion) return;
    rows.value = (response.data?.list ?? []) as SiswaListRow[];
    totalRow.value = Number(response.data?.total ?? 0);
    if (currentPage.value > totalPages.value) {
      currentPage.value = totalPages.value;
      await loadStudents();
    }
  } catch (error) {
    if (requestVersion !== listRequestVersion) return;
    rows.value = [];
    totalRow.value = 0;
    listError.value = 'Daftar siswa belum dapat dimuat.';
    console.error('Gagal memuat daftar siswa cetak:', getSafeErrorDiagnostics(error));
  } finally {
    if (requestVersion === listRequestVersion) loading.value = false;
  }
}

function changePage(page: number) {
  if (
    selectionLocked.value ||
    page < 1 ||
    page > totalPages.value ||
    page === currentPage.value
  ) {
    return;
  }
  currentPage.value = page;
  void loadStudents();
}

function mergeIds(ids: number[]) {
  selectionResetNotice.value = '';
  const merged = [...selectedIds.value];
  const seen = new Set(merged);
  for (const id of ids) {
    if (!seen.has(id)) {
      seen.add(id);
      merged.push(id);
    }
  }
  selectedIds.value = merged;
  invalidatePreparedSnapshot();
}

function removeIds(ids: number[]) {
  const removed = new Set(ids);
  selectedIds.value = selectedIds.value.filter((id) => !removed.has(id));
  invalidatePreparedSnapshot();
}

function toggleStudent(id: number, checked: boolean) {
  if (selectionLocked.value) return;
  if (checked) mergeIds([id]);
  else removeIds([id]);
}

function togglePage(checked: boolean) {
  if (selectionLocked.value) return;
  if (checked) mergeIds(pageIds.value);
  else removeIds(pageIds.value);
}

async function selectAllFiltered() {
  if (!canSelectAllFiltered.value) return;
  const requestVersion = ++selectAllRequestVersion;
  selectingAll.value = true;
  selectionError.value = '';
  selectionResetNotice.value = '';
  invalidatePreparedSnapshot();
  const collected: number[] = [];
  const seen = new Set<number>();
  let page = 1;
  let expectedTotal: number | null = null;
  try {
    while (true) {
      const response = await siswaService.getAll(
        searchQuery.value.trim(),
        LIST_BATCH_SIZE,
        page,
        kelasParam(),
      );
      if (requestVersion !== selectAllRequestVersion) return;
      const list = (response.data?.list ?? []) as SiswaListRow[];
      const total = Number(response.data?.total ?? 0);
      if (expectedTotal === null) expectedTotal = total;
      if (total !== expectedTotal) {
        throw new Error('Hasil filter berubah saat memilih semua siswa.');
      }
      if (list.length === 0 && collected.length < expectedTotal) {
        throw new Error('Sebagian hasil filter tidak dapat dimuat.');
      }
      for (const row of list) {
        if (!seen.has(row.id)) {
          seen.add(row.id);
          collected.push(row.id);
        }
      }
      if (collected.length >= expectedTotal) break;
      page += 1;
      if (page > Math.ceil(expectedTotal / LIST_BATCH_SIZE) + 1) {
        throw new Error('Jumlah hasil filter tidak konsisten. Muat ulang daftar.');
      }
    }
    if (collected.length !== expectedTotal) {
      throw new Error('Sebagian hasil filter tidak dapat dipilih. Muat ulang daftar.');
    }
    if (requestVersion !== selectAllRequestVersion) return;
    selectedIds.value = collected;
  } catch (error) {
    if (requestVersion !== selectAllRequestVersion) return;
    selectedIds.value = [];
    selectionError.value = apiErrorMessage(
      error,
      error instanceof Error ? error.message : 'Gagal memilih semua hasil filter.',
    );
  } finally {
    if (requestVersion === selectAllRequestVersion) selectingAll.value = false;
  }
}

function clearSelection() {
  if (selectionLocked.value) return;
  selectedIds.value = [];
  selectionError.value = '';
  selectionResetNotice.value = '';
  invalidatePreparedSnapshot();
}

function setSide(nextSide: KartuSiswaSide) {
  if (side.value === nextSide || isBusy.value) return;
  side.value = nextSide;
  invalidatePreparedSnapshot();
}

async function mapWithConcurrency<T, R>(
  items: readonly T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const result = new Array<R>(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      result[index] = await worker(items[index]!, index);
    }
  });
  const settled = await Promise.allSettled(workers);
  const failure = settled.find(
    (item): item is PromiseRejectedResult => item.status === 'rejected',
  );
  if (failure) throw failure.reason;
  return result;
}

async function loadPrintAssets(
  templateData: PengaturanKartuSiswaData,
): Promise<KartuSiswaPrintAssets> {
  const keys: KartuSiswaAsset[] = [
    'background_depan',
    'background_belakang',
    'tanda_tangan',
    'stempel',
  ];
  const createdUrls: string[] = [];
  try {
    const loaded = await mapWithConcurrency(keys, 4, async (key) => {
      if (!templateData.assets[key]) return { key, url: null };
      const blob = await pengaturanKartuSiswaService.getAsset(key);
      const url = URL.createObjectURL(blob);
      createdUrls.push(url);
      return { key, url };
    });
    const assets: KartuSiswaPrintAssets = {
      background_depan: null,
      background_belakang: null,
      tanda_tangan: null,
      stempel: null,
      logo: getSchoolLogoUrl(templateData.sekolah.logo, ''),
    };
    for (const asset of loaded) assets[asset.key] = asset.url;
    return assets;
  } catch (error) {
    for (const url of createdUrls) URL.revokeObjectURL(url);
    throw error;
  }
}

function toStudent(student: SiswaPrintData): KartuSiswaStudent {
  const birth = [student.birth_place, formatTanggalLahir(student.birth_date)]
    .filter(Boolean)
    .join(', ');
  return {
    id: student.id,
    name: student.name,
    nis: student.nis ?? '',
    kelas: student.kelas ?? '',
    birth,
    address: student.address ?? '',
    photoUrl: resolveApiMediaUrl(student.photo),
  };
}

function imageLoadFailure(): Error {
  return new Error('Gambar kartu siswa gagal dimuat. Periksa foto atau aset kartu lalu coba lagi.');
}

async function waitForImage(image: HTMLImageElement) {
  if (!image.getAttribute('src')) return;
  if (typeof image.decode === 'function') {
    let timeout: ReturnType<typeof setTimeout> | null = null;
    try {
      await Promise.race([
        image.decode(),
        new Promise<never>((_resolve, reject) => {
          timeout = setTimeout(() => reject(imageLoadFailure()), PRINT_IMAGE_TIMEOUT_MS);
        }),
      ]);
      return;
    } catch {
      throw imageLoadFailure();
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  }
  if (image.complete) {
    if (image.naturalWidth > 0) return;
    throw imageLoadFailure();
  }
  await new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => reject(imageLoadFailure()), PRINT_IMAGE_TIMEOUT_MS);
    const finish = () => {
      clearTimeout(timeout);
      image.removeEventListener('load', finish);
      image.removeEventListener('error', fail);
      if (image.naturalWidth > 0) resolve();
      else reject(imageLoadFailure());
    };
    const fail = () => {
      clearTimeout(timeout);
      image.removeEventListener('load', finish);
      image.removeEventListener('error', fail);
      reject(imageLoadFailure());
    };
    image.addEventListener('load', finish, { once: true });
    image.addEventListener('error', fail, { once: true });
  });
}

async function waitForImages(root: ParentNode) {
  await Promise.all(
    Array.from(root.querySelectorAll('img')).map((image) => waitForImage(image)),
  );
  if ('fonts' in document) await document.fonts.ready;
}

async function waitForStylesheets(printDocument: Document) {
  const stylesheets = Array.from(
    printDocument.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'),
  ).filter((link) => !link.sheet);
  await Promise.all(
    stylesheets.map(
      (link) =>
        new Promise<void>((resolve, reject) => {
          const timeout = setTimeout(
            () => reject(new Error('Stylesheet dokumen cetak gagal dimuat.')),
            5000,
          );
          const finish = () => {
            clearTimeout(timeout);
            link.removeEventListener('load', finish);
            link.removeEventListener('error', fail);
            resolve();
          };
          const fail = () => {
            clearTimeout(timeout);
            link.removeEventListener('load', finish);
            link.removeEventListener('error', fail);
            reject(new Error('Stylesheet dokumen cetak gagal dimuat.'));
          };
          link.addEventListener('load', finish, { once: true });
          link.addEventListener('error', fail, { once: true });
        }),
    ),
  );
}

function updatePreviewScale() {
  const viewport = previewViewport.value;
  const horizontalPadding = viewport
    ? parseFloat(getComputedStyle(viewport).paddingLeft) +
      parseFloat(getComputedStyle(viewport).paddingRight)
    : 0;
  const width = Math.max(0, (viewport?.clientWidth ?? 0) - horizontalPadding);
  previewScale.value = width > 0 ? Math.min(1, width / A4_WIDTH_PX) : 1;
  void nextTick(() => {
    const contentHeight = printPagesRef.value?.scrollHeight ?? 0;
    previewScaledHeight.value = Math.ceil(contentHeight * previewScale.value);
  });
}

function attachPreviewObserver() {
  previewResizeObserver?.disconnect();
  if (!previewViewport.value) return;
  previewResizeObserver = new ResizeObserver(updatePreviewScale);
  previewResizeObserver.observe(previewViewport.value);
  updatePreviewScale();
}

async function preparePreview() {
  if (!canPrepare.value) return;
  const requestVersion = ++prepareRequestVersion;
  const requestedIds = [...new Set(selectedIds.value)];
  const requestedSide = side.value;
  preparing.value = true;
  prepareError.value = '';
  printError.value = '';
  previewReady.value = false;
  cleanupSnapshot();
  let pendingAssets: KartuSiswaPrintAssets | null = null;
  try {
    const templateResponse = await pengaturanKartuSiswaService.get();
    if (requestVersion !== prepareRequestVersion) return;
    if (!templateResponse?.data) {
      throw new Error('Pengaturan kartu siswa tidak lengkap.');
    }
    const templateData = templateResponse.data as PengaturanKartuSiswaData;
    const printStudents = await loadKartuSiswaPrintDataInBatches(
      requestedIds,
      async (batch) => {
        const response = await siswaService.preparePrintData([...batch]);
        return (response.data ?? []) as SiswaPrintData[];
      },
      {
        isCurrent: () => requestVersion === prepareRequestVersion,
      },
    );
    if (!printStudents) return;
    const returnedIds = printStudents.map((student) => student.id);
    if (
      printStudents.length !== requestedIds.length ||
      new Set(returnedIds).size !== requestedIds.length ||
      returnedIds.some((id) => !requestedIds.includes(id))
    ) {
      throw new Error('Snapshot siswa tidak lengkap. Muat ulang lalu coba lagi.');
    }

    pendingAssets = await loadPrintAssets(templateData);
    if (requestVersion !== prepareRequestVersion) {
      revokeAssets(pendingAssets);
      pendingAssets = null;
      return;
    }
    const qrImages = await mapWithConcurrency(printStudents, 4, async (student) => {
      if (!student.qr_payload.startsWith('selanga:student:v1:')) {
        throw new Error(`QR siswa ${student.name} tidak valid.`);
      }
      return [student.id, await renderQrDataUrl(student.qr_payload)] as const;
    });
    if (requestVersion !== prepareRequestVersion) {
      revokeAssets(pendingAssets);
      return;
    }

    const students = requestedIds.map((id) => {
      const student = printStudents.find((candidate) => candidate.id === id);
      if (!student) throw new Error('Snapshot siswa berubah. Muat ulang lalu coba lagi.');
      return toStudent(student);
    });
    const nextSnapshot: PrintSnapshot = {
      side: requestedSide,
      students,
      templateData,
      assets: pendingAssets,
      qrByStudentId: Object.fromEntries(qrImages),
    };
    pendingAssets = null;
    snapshot.value = nextSnapshot;
    await nextTick();
    attachPreviewObserver();
    await nextTick();
    const root = printPagesRef.value;
    if (!root) throw new Error('Pratinjau kartu belum siap.');
    await waitForImages(root);
    if (requestVersion !== prepareRequestVersion) return;
    previewReady.value = true;
    updatePreviewScale();
  } catch (error) {
    if (requestVersion === prepareRequestVersion) {
      if (pendingAssets) revokeAssets(pendingAssets);
      cleanupSnapshot();
      prepareError.value = apiErrorMessage(
        error,
        error instanceof Error ? error.message : 'Pratinjau kartu gagal disiapkan.',
      );
      console.error('Gagal menyiapkan pratinjau kartu siswa:', getSafeErrorDiagnostics(error));
    } else if (pendingAssets) {
      revokeAssets(pendingAssets);
    }
  } finally {
    if (requestVersion === prepareRequestVersion) preparing.value = false;
  }
}

function cleanupPrintFrame() {
  if (printCleanupTimer) {
    clearTimeout(printCleanupTimer);
    printCleanupTimer = null;
  }
  activePrintFrame?.remove();
  activePrintFrame = null;
}

function printDocumentCss() {
  return `
    @page { size: A4 portrait; margin: 0; }
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      background: #fff !important;
      print-color-adjust: exact;
      -webkit-print-color-adjust: exact;
    }
    body { overflow: visible !important; }
    .kartu-siswa-print-pages {
      gap: 0 !important;
      background: #fff !important;
    }
    .kartu-siswa-print-page {
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .kartu-siswa-print-page + .kartu-siswa-print-page {
      break-before: page;
      page-break-before: always;
    }
  `;
}

async function printCards() {
  if (!canPrint.value || printing.value) return;
  printing.value = true;
  printError.value = '';
  try {
    const source = printPagesRef.value;
    if (!source) throw new Error('Pratinjau kartu belum siap.');
    cleanupPrintFrame();
    const frame = document.createElement('iframe');
    frame.title = 'Dokumen cetak kartu siswa';
    frame.setAttribute('aria-hidden', 'true');
    Object.assign(frame.style, {
      position: 'fixed',
      left: '-10000px',
      top: '0',
      width: '210mm',
      height: '297mm',
      border: '0',
      opacity: '0',
      pointerEvents: 'none',
    });
    document.body.appendChild(frame);
    activePrintFrame = frame;
    const printDocument = frame.contentDocument;
    const printWindow = frame.contentWindow;
    if (!printDocument || !printWindow) throw new Error('Dokumen cetak tidak dapat dibuat.');
    printDocument.open();
    printDocument.write('<!doctype html><html><head></head><body></body></html>');
    printDocument.close();
    for (const node of Array.from(document.head.querySelectorAll('link[rel="stylesheet"], style'))) {
      printDocument.head.appendChild(node.cloneNode(true));
    }
    const style = printDocument.createElement('style');
    style.textContent = printDocumentCss();
    printDocument.head.appendChild(style);
    printDocument.body.appendChild(source.cloneNode(true));
    await waitForStylesheets(printDocument);
    await waitForImages(printDocument);
    if (printDocument.fonts) await printDocument.fonts.ready;
    if (!activePrintFrame) return;
    const cleanup = () => {
      if (activePrintFrame === frame) cleanupPrintFrame();
    };
    printWindow.addEventListener('afterprint', cleanup, { once: true });
    printCleanupTimer = setTimeout(cleanup, 120000);
    printWindow.focus();
    printWindow.print();
  } catch (error) {
    cleanupPrintFrame();
    printError.value = apiErrorMessage(
      error,
      error instanceof Error ? error.message : 'Dokumen cetak gagal dibuka.',
    );
    console.error('Gagal membuka dialog cetak kartu siswa:', getSafeErrorDiagnostics(error));
  } finally {
    printing.value = false;
  }
}

watch([searchQuery, kelasFilter], () => {
  if (isBusy.value) return;
  listRequestVersion += 1;
  loading.value = true;
  if (selectedIds.value.length > 0) {
    selectionResetNotice.value =
      'Pilihan sebelumnya dihapus karena pencarian atau filter kelas berubah.';
  }
  selectedIds.value = [];
  selectionError.value = '';
  invalidatePreparedSnapshot();
  currentPage.value = 1;
  if (filterTimer) clearTimeout(filterTimer);
  filterTimer = setTimeout(() => {
    void loadStudents();
  }, 350);
});

watch(
  () => snapshot.value?.students.length ?? 0,
  () => {
    void nextTick(() => {
      attachPreviewObserver();
      updatePreviewScale();
    });
  },
);

onMounted(() => {
  void Promise.all([loadKelas(), loadStudents()]);
});

onBeforeUnmount(() => {
  listRequestVersion += 1;
  kelasRequestVersion += 1;
  selectAllRequestVersion += 1;
  prepareRequestVersion += 1;
  if (filterTimer) clearTimeout(filterTimer);
  previewResizeObserver?.disconnect();
  revokeAssets(snapshot.value?.assets);
  cleanupPrintFrame();
});
</script>

<template>
  <section class="space-y-6 px-4 py-6 sm:space-y-8 sm:px-8">
    <div
      class="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-6"
    >
      <div class="flex flex-wrap items-start justify-between gap-5">
        <div class="min-w-0">
          <p class="text-[11px] font-black uppercase tracking-[0.2em] school-theme-accent">
            Cetak massal
          </p>
          <h2 class="mt-1.5 text-xl font-black text-gray-900 dark:text-white sm:text-2xl">
            Cetak Kartu Siswa
          </h2>
          <p class="mt-2 max-w-2xl text-sm leading-6 text-gray-500 dark:text-gray-400">
            Pilih siswa, siapkan pratinjau dari template tersimpan, lalu cetak kartu nyata pada
            kertas A4.
          </p>
        </div>
        <div
          class="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm dark:border-gray-700 dark:bg-gray-950/50"
          aria-live="polite"
        >
          <span class="font-bold text-gray-900 dark:text-white">{{ selectedCount }}</span>
          <span class="text-gray-500 dark:text-gray-400"> siswa dipilih</span>
        </div>
      </div>

      <div class="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_280px_auto]">
        <label class="relative block">
          <span class="sr-only">Cari nama atau NIS siswa</span>
          <IconSearch
            size="18"
            aria-hidden="true"
            class="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            v-model="searchQuery"
            type="search"
            :disabled="isBusy"
            placeholder="Cari nama atau NIS..."
            class="h-12 w-full rounded-xl border border-gray-300 bg-white pl-11 pr-4 text-sm text-gray-900 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:focus:ring-slate-700"
          />
        </label>
        <label>
          <span class="sr-only">Filter kelas</span>
          <select
            v-model="kelasFilter"
            :disabled="isBusy"
            class="h-12 w-full rounded-xl border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-800 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200 disabled:opacity-60 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:focus:ring-slate-700"
          >
            <option value="all">Semua kelas</option>
            <option value="unassigned">Belum ada kelas</option>
            <option v-for="kelas in kelasOptions" :key="kelas.id" :value="kelas.id">
              {{ kelas.name || `Kelas ${kelas.id}` }}
            </option>
          </select>
        </label>
        <button
          type="button"
          class="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-gray-300 px-4 text-sm font-bold text-gray-700 transition hover:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
          :disabled="isBusy || loading"
          @click="loadStudents"
        >
          <IconRefresh size="17" aria-hidden="true" />
          Muat ulang
        </button>
      </div>
      <p v-if="kelasError" class="mt-3 text-xs font-semibold text-amber-700 dark:text-amber-300">
        {{ kelasError }}
        <button type="button" class="underline" @click="loadKelas">Coba lagi</button>
      </p>
    </div>

    <div
      class="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900"
    >
      <div
        class="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-gray-50 p-4 dark:border-gray-800 dark:bg-gray-950/50 sm:px-6"
      >
        <label class="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200">
          <input
            type="checkbox"
            class="h-4 w-4 rounded border-gray-300"
            :checked="allOnPageSelected"
            :indeterminate="pagePartiallySelected"
            :disabled="selectionLocked || rows.length === 0"
            @change="togglePage(($event.target as HTMLInputElement).checked)"
          />
          Pilih halaman ini
        </label>
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-xl border border-gray-300 px-3 py-2 text-xs font-bold text-gray-700 transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
            :disabled="!canSelectAllFiltered"
            @click="selectAllFiltered"
          >
            <IconChecks size="16" aria-hidden="true" />
            {{ selectingAll ? 'Memilih semua...' : `Pilih seluruh hasil filter (${totalRow} siswa)` }}
          </button>
          <button
            type="button"
            class="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 disabled:opacity-50 dark:text-rose-300 dark:hover:bg-rose-950/40"
            :disabled="selectedCount === 0 || selectionLocked"
            @click="clearSelection"
          >
            <IconCircleMinus size="16" aria-hidden="true" />
            Hapus pilihan
          </button>
        </div>
      </div>

      <div v-if="listError" class="m-4 rounded-xl border border-rose-200 bg-rose-50 p-4 sm:m-6" role="alert">
        <p class="text-sm font-semibold text-rose-800 dark:text-rose-200">{{ listError }}</p>
        <button
          type="button"
          class="mt-3 rounded-lg bg-rose-700 px-4 py-2 text-xs font-bold text-white"
          @click="loadStudents"
        >
          Coba lagi
        </button>
      </div>
      <div
        v-else-if="loading"
        class="flex min-h-48 items-center justify-center gap-3 p-6 text-sm font-semibold text-gray-500"
        role="status"
      >
        <span class="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-slate-700" />
        Memuat siswa...
      </div>
      <div
        v-else-if="rows.length === 0"
        class="flex min-h-48 flex-col items-center justify-center p-6 text-center"
      >
        <IconCards size="30" aria-hidden="true" class="text-gray-300 dark:text-gray-600" />
        <p class="mt-3 text-sm font-bold text-gray-700 dark:text-gray-200">
          Tidak ada siswa pada filter ini
        </p>
        <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Ubah pencarian atau filter kelas untuk melihat siswa.
        </p>
      </div>
      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[680px] text-left text-sm">
          <thead class="border-b border-gray-200 bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 dark:border-gray-800 dark:bg-gray-950">
            <tr>
              <th class="w-16 px-4 py-3 sm:px-6"><span class="sr-only">Pilih</span></th>
              <th class="px-4 py-3">Nama & NIS</th>
              <th class="px-4 py-3">Kelas</th>
              <th class="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100 dark:divide-gray-800">
            <tr
              v-for="row in rows"
              :key="row.id"
              class="transition hover:bg-slate-50 dark:hover:bg-gray-800/60"
            >
              <td class="px-4 py-3 sm:px-6">
                <input
                  :id="`pilih-siswa-${row.id}`"
                  type="checkbox"
                  class="h-4 w-4 rounded border-gray-300"
                  :checked="selectedSet.has(row.id)"
                  :disabled="selectionLocked"
                  @change="toggleStudent(row.id, ($event.target as HTMLInputElement).checked)"
                />
              </td>
              <td class="px-4 py-3">
                <label :for="`pilih-siswa-${row.id}`" class="cursor-pointer">
                  <span class="block font-bold text-gray-900 dark:text-white">{{ row.name }}</span>
                  <span class="mt-0.5 block text-xs text-gray-500">NIS {{ row.nis || '-' }}</span>
                </label>
              </td>
              <td class="px-4 py-3 text-gray-700 dark:text-gray-300">
                {{ row.kelas || 'Belum ada kelas' }}
                <span class="block text-xs text-gray-400">Tingkat {{ row.level }}</span>
              </td>
              <td class="px-4 py-3 text-xs font-bold uppercase tracking-wide text-gray-600 dark:text-gray-300">
                {{ row.status }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <Pagination
        v-if="totalRow > 0"
        :current-page="currentPage"
        :total-pages="totalPages"
        :total-row="totalRow"
        @page-now="changePage"
        @prev-page="changePage(currentPage - 1)"
        @next-page="changePage(currentPage + 1)"
      />
    </div>
    <p
      v-if="selectionError"
      class="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200"
      role="alert"
    >
      {{ selectionError }}
    </p>
    <p
      v-else-if="selectionResetNotice"
      class="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-semibold text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200"
      role="status"
    >
      {{ selectionResetNotice }}
    </p>

    <div
      class="grid grid-cols-1 gap-5 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end sm:p-6"
    >
      <fieldset :disabled="isBusy">
        <legend class="text-sm font-bold text-gray-700 dark:text-gray-200">Sisi yang dicetak</legend>
        <div class="mt-3 flex flex-wrap gap-2">
          <button
            v-for="option in [
              { value: 'depan' as const, label: 'Depan saja' },
              { value: 'belakang' as const, label: 'Belakang saja' },
            ]"
            :key="option.value"
            type="button"
            class="rounded-xl border px-4 py-2.5 text-sm font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700"
            :class="
              side === option.value
                ? 'border-slate-800 bg-slate-900 text-white dark:border-slate-200 dark:bg-slate-100 dark:text-slate-900'
                : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200'
            "
            :aria-pressed="side === option.value"
            @click="setSide(option.value)"
          >
            {{ option.label }}
          </button>
        </div>
        <p class="mt-3 text-xs leading-5 text-gray-500 dark:text-gray-400">
          Untuk mencetak dua sisi, lakukan dua pekerjaan terpisah. Penjajaran sisi belakang
          bergantung pada printer dan dilakukan manual.
        </p>
      </fieldset>
      <button
        type="button"
        class="school-theme-primary-action inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50"
        :disabled="!canPrepare"
        @click="preparePreview"
      >
        <span
          v-if="preparing"
          class="h-5 w-5 animate-spin rounded-full border-2 border-white/40 border-t-white"
        />
        <IconCards v-else size="18" aria-hidden="true" />
        {{ preparing ? 'Menyiapkan pratinjau...' : 'Siapkan Pratinjau' }}
      </button>
    </div>

    <div
      v-if="prepareError"
      class="rounded-2xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-900 dark:bg-rose-950/30 sm:p-6"
      role="alert"
    >
      <div class="flex items-start gap-3">
        <IconAlertTriangle size="20" class="mt-0.5 shrink-0 text-rose-700 dark:text-rose-300" />
        <div>
          <p class="text-sm font-bold text-rose-800 dark:text-rose-200">{{ prepareError }}</p>
          <button
            type="button"
            class="mt-3 rounded-lg bg-rose-700 px-4 py-2 text-xs font-bold text-white"
            @click="preparePreview"
          >
            Coba lagi
          </button>
        </div>
      </div>
    </div>

    <section
      v-if="snapshot"
      class="rounded-2xl border border-gray-200 bg-gray-100 p-4 shadow-sm dark:border-gray-800 dark:bg-gray-950 sm:p-6"
      aria-labelledby="pratinjau-cetak-kartu-title"
      :aria-busy="preparing || !previewReady"
    >
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p class="text-[11px] font-black uppercase tracking-[0.2em] school-theme-accent">
            Pratinjau snapshot
          </p>
          <h3
            id="pratinjau-cetak-kartu-title"
            class="mt-1 text-lg font-black text-gray-900 dark:text-white"
          >
            {{ snapshot.students.length }} kartu · {{ pageCount }} halaman A4
          </h3>
          <p class="mt-1 text-xs text-gray-500 dark:text-gray-400">
            Sisi {{ snapshot.side }} · 2 × 4 kartu per halaman · tanpa duplex otomatis
          </p>
        </div>
        <button
          type="button"
          class="inline-flex min-h-11 items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white transition hover:bg-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
          :disabled="!canPrint"
          @click="printCards"
        >
          <IconPrinter size="18" aria-hidden="true" />
          {{ printing ? 'Membuka cetak...' : 'Cetak kartu A4' }}
        </button>
      </div>

      <div
        class="mt-5 rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs leading-5 text-sky-900 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-100"
      >
        Pada dialog browser pilih A4 portrait, skala 100% / actual size, matikan header dan footer,
        serta aktifkan background graphics.
      </div>
      <p
        v-if="printError"
        class="mt-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-200"
        role="alert"
      >
        {{ printError }}
      </p>

      <div
        ref="previewViewport"
        class="mt-5 overflow-hidden rounded-xl border border-gray-300 bg-gray-300 p-2 dark:border-gray-700"
      >
        <div :style="{ height: `${previewScaledHeight}px` }">
          <div
            :style="{
              transform: `scale(${previewScale})`,
              transformOrigin: 'top left',
            }"
          >
            <div ref="printPagesRef">
              <KartuSiswaPrintPages
                :students="snapshot.students"
                :template-data="snapshot.templateData"
                :side="snapshot.side"
                :assets="snapshot.assets"
                :qr-by-student-id="snapshot.qrByStudentId"
              />
            </div>
          </div>
        </div>
      </div>
      <div
        v-if="!previewReady"
        class="mt-3 flex items-center gap-2 text-xs font-semibold text-gray-500"
        role="status"
      >
        <span class="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-slate-700" />
        Menunggu gambar dan QR siap...
      </div>
    </section>
  </section>
</template>
