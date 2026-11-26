<script setup lang="ts">
import { useNotification } from '@/composables/useNotification';
import { API_URL } from '@/config/config';
import {
  pembayaranSppService,
  type SppBill,
  type SppPaymentResponse,
  type SppStudentLookupResponse,
  type SppStudentProfile,
} from '@/service/sekolah/pembayaran_spp';
import { useSekolahStore } from '@/stores/sekolahStore';
import {
  IconCash,
  IconEye,
  IconReceipt2,
  IconRefresh,
  IconSearch,
  IconUser,
} from '@tabler/icons-vue';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';

import LightButton from '@/components/Button/LightButton.vue';
import BaseTable from '@/components/Table/BaseTable.vue';
import DetailTransaksiFormModal from './components/DetailTransaksiFormModal.vue';
import KwitansiSppModal from './components/KwitansiSppModal.vue';
import { formatRupiah, formatSppPeriod } from './kwitansiSpp';

const { displayNotification } = useNotification();
const sekolahStore = useSekolahStore();

const tableColumns = [
  {
    key: 'invoice',
    label: 'No. Transaksi',
    headerClass: 'text-left pl-6',
    cellClass: 'text-left pl-6',
  },
  {
    key: 'siswa',
    label: 'Nama Siswa',
    headerClass: 'text-left pl-6',
    cellClass: 'text-left pl-6',
  },
  {
    key: 'pembayar',
    label: 'Atas Nama',
    headerClass: 'text-left pl-6',
    cellClass: 'text-left pl-6',
  },
  {
    key: 'amount_paid',
    label: 'Pembayaran',
    headerClass: 'text-right pr-6',
    cellClass: 'text-right pr-6 font-bold text-indigo-700',
  },
  {
    key: 'waktu',
    label: 'Waktu Pembayaran',
    headerClass: 'text-center',
    cellClass: 'text-center text-sm',
  },
  {
    key: 'penerima',
    label: 'Penerima',
    headerClass: 'text-center',
    cellClass: 'text-center text-sm',
  },
];

const dataRiwayat = ref<any[]>([]);
const isLoading = ref(false);
const searchQuery = ref('');
const tableRequestVersion = ref(0);

const isDetailModalOpen = ref(false);
const selectedRowId = ref<number | null>(null);
const isReceiptOpen = ref(false);
const receiptInvoiceId = ref<number | null>(null);

const nisInput = ref('');
const selectedStudent = ref<SppStudentProfile | null>(null);
const studentPhotoFailed = ref(false);
const selectedStudentPhoto = computed(() =>
  selectedStudent.value?.photo ? `${API_URL}${selectedStudent.value.photo}` : '',
);
watch(selectedStudent, () => {
  studentPhotoFailed.value = false;
});
const bills = ref<SppBill[]>([]);
const selectedBillIds = ref<number[]>([]);
const isSearching = ref(false);
const searchError = ref('');
const isPaying = ref(false);
const paymentRequestActive = ref(false);
const isRefreshingBills = ref(false);
const billsNeedRefresh = ref(false);
const paymentSuccessMessage = ref('');
const paymentWarning = ref('');
const paymentWarningTitle = ref('');
const paymentUncertain = ref(false);

let lookupVersion = 0;
let schoolContextVersion = 0;
let activeLookupController: AbortController | null = null;
let componentActive = true;

const selectedStudentInitial = computed(
  () => selectedStudent.value?.name?.trim().charAt(0).toUpperCase() || '?',
);
const selectedStudentClass = computed(
  () => selectedStudent.value?.kelas?.name || 'Kelas belum tersedia',
);
const selectedBills = computed(() =>
  bills.value.filter((bill) => selectedBillIds.value.includes(bill.id)),
);
const selectedBillCount = computed(() => selectedBills.value.length);
const totalPayment = computed(() =>
  selectedBills.value.reduce((total, bill) => total + Number(bill.amount_billed || 0), 0),
);
const isAllSelected = computed(
  () =>
    bills.value.length > 0 &&
    selectedBillIds.value.length === bills.value.length &&
    bills.value.every((bill) => selectedBillIds.value.includes(bill.id)),
);
const hasPartialSelection = computed(
  () => selectedBillIds.value.length > 0 && !isAllSelected.value,
);
const canPay = computed(
  () =>
    Boolean(selectedStudent.value) &&
    selectedBillIds.value.length > 0 &&
    Number.isInteger(totalPayment.value) &&
    totalPayment.value > 0 &&
    !isSearching.value &&
    !isPaying.value &&
    !paymentRequestActive.value &&
    !isRefreshingBills.value &&
    !billsNeedRefresh.value,
);

const requestErrorMessage = (error: any, fallback: string) => {
  const message = error?.response?.data?.message;
  if (Array.isArray(message)) return message[0] || fallback;
  return message || fallback;
};

const clearSelection = () => {
  selectedBillIds.value = [];
};

const abortLookup = () => {
  activeLookupController?.abort();
  activeLookupController = null;
};

const resetWorkspace = () => {
  lookupVersion += 1;
  abortLookup();
  selectedStudent.value = null;
  bills.value = [];
  clearSelection();
  isSearching.value = false;
  isPaying.value = false;
  isRefreshingBills.value = false;
  searchError.value = '';
  billsNeedRefresh.value = false;
  paymentSuccessMessage.value = '';
  paymentWarning.value = '';
  paymentWarningTitle.value = '';
  paymentUncertain.value = false;
  closeReceipt();
  isDetailModalOpen.value = false;
  selectedRowId.value = null;
};

const loadStudentByNis = async (nis: string, options: { preserveStudent?: boolean } = {}) => {
  if (isPaying.value) return;

  const preserveStudent = options.preserveStudent === true;
  const previousStudentId = selectedStudent.value?.id;
  const requestId = ++lookupVersion;
  abortLookup();
  const controller = new AbortController();
  activeLookupController = controller;
  const schoolUuid = sekolahStore.uuid;
  const schoolContextVersionAtStart = schoolContextVersion;

  if (preserveStudent) {
    clearSelection();
    isRefreshingBills.value = true;
    if (!paymentUncertain.value) {
      paymentWarning.value = '';
      paymentWarningTitle.value = '';
    }
  } else {
    selectedStudent.value = null;
    bills.value = [];
    clearSelection();
    searchError.value = '';
    isSearching.value = true;
    billsNeedRefresh.value = false;
    paymentSuccessMessage.value = '';
    if (!paymentUncertain.value) {
      paymentWarning.value = '';
      paymentWarningTitle.value = '';
    }
  }

  const isCurrentRequest = () =>
    requestId === lookupVersion &&
    schoolUuid === sekolahStore.uuid &&
    schoolContextVersionAtStart === schoolContextVersion &&
    !controller.signal.aborted;

  try {
    const response = await pembayaranSppService.findSiswaByNis(nis, controller.signal);
    if (!isCurrentRequest()) return;

    const result: SppStudentLookupResponse['data'] = response.data;
    if (!result?.siswa) {
      throw new Error('Data siswa tidak lengkap.');
    }
    if (preserveStudent && previousStudentId && result.siswa.id !== previousStudentId) {
      return;
    }

    selectedStudent.value = result.siswa;
    bills.value = Array.isArray(result.list) ? result.list : [];
    clearSelection();
    billsNeedRefresh.value = false;
    if (paymentUncertain.value) {
      paymentWarningTitle.value = 'Status pembayaran belum pasti';
      paymentWarning.value =
        'Daftar tagihan sudah dimuat ulang, tetapi transaksi sebelumnya tetap perlu diperiksa di tabel transaksi hari ini.';
    } else {
      paymentWarning.value = '';
    }
  } catch (error: any) {
    if (!isCurrentRequest()) return;
    const message = requestErrorMessage(
      error,
      preserveStudent ? 'Tagihan terbaru gagal dimuat.' : 'Siswa tidak dapat ditemukan.',
    );

    if (preserveStudent) {
      billsNeedRefresh.value = true;
      if (paymentUncertain.value) {
        paymentWarningTitle.value = 'Status pembayaran belum pasti';
        paymentWarning.value = `${message} Status commit sebelumnya masih perlu diperiksa di transaksi hari ini.`;
      } else {
        paymentWarningTitle.value = 'Pembayaran berhasil, tagihan belum dapat diperbarui';
        paymentWarning.value = `${message} Pembayaran sebelumnya tidak perlu diulang.`;
      }
      displayNotification(message, 'warning');
    } else {
      selectedStudent.value = null;
      bills.value = [];
      clearSelection();
      searchError.value = message;
    }
  } finally {
    if (requestId === lookupVersion) {
      isSearching.value = false;
      isRefreshingBills.value = false;
      if (activeLookupController === controller) {
        activeLookupController = null;
      }
    }
  }
};

const handleLookup = () => {
  if (isPaying.value) return;
  const nis = nisInput.value.trim();
  if (!nis) {
    resetWorkspace();
    searchError.value = 'NIS wajib diisi.';
    return;
  }
  nisInput.value = nis;
  void loadStudentByNis(nis);
};

const refreshSelectedStudent = async () => {
  const nis = selectedStudent.value?.nis?.trim();
  if (!nis || isPaying.value) return;
  await loadStudentByNis(nis, { preserveStudent: true });
};

const toggleBill = (billId: number) => {
  if (isPaying.value) return;
  const index = selectedBillIds.value.indexOf(billId);
  if (index === -1) {
    selectedBillIds.value = [...selectedBillIds.value, billId];
  } else {
    selectedBillIds.value = selectedBillIds.value.filter((id) => id !== billId);
  }
};

const selectAll = (checked: boolean) => {
  if (isPaying.value) return;
  selectedBillIds.value = checked ? bills.value.map((bill) => bill.id) : [];
};

const openReceipt = (invoiceId: number) => {
  receiptInvoiceId.value = invoiceId;
  isReceiptOpen.value = true;
};

const closeReceipt = () => {
  isReceiptOpen.value = false;
  receiptInvoiceId.value = null;
};

const openDetailModal = (row: any) => {
  selectedRowId.value = row.id;
  isDetailModalOpen.value = true;
};

const handleOpenReceiptFromDetail = (invoiceId: number) => {
  isDetailModalOpen.value = false;
  openReceipt(invoiceId);
};

const processPayment = async () => {
  if (paymentRequestActive.value || !canPay.value || !selectedStudent.value) return;

  const studentSnapshot = selectedStudent.value;
  const billIdsSnapshot = [...selectedBillIds.value];
  const amountSnapshot = totalPayment.value;
  const paymentSchoolUuid = sekolahStore.uuid;
  const paymentSchoolContextVersion = schoolContextVersion;
  const paymentContextIsCurrent = () =>
    componentActive &&
    sekolahStore.uuid === paymentSchoolUuid &&
    schoolContextVersion === paymentSchoolContextVersion;
  if (!studentSnapshot.nis || billIdsSnapshot.length === 0 || amountSnapshot <= 0) {
    displayNotification('Data pembayaran belum lengkap.', 'error');
    return;
  }

  paymentRequestActive.value = true;
  isPaying.value = true;
  paymentWarning.value = '';
  paymentWarningTitle.value = '';
  paymentUncertain.value = false;
  paymentSuccessMessage.value = '';
  let paymentSucceeded = false;
  let invoiceId: number | null = null;

  try {
    const response = await pembayaranSppService.processPayment({
      siswa_id: studentSnapshot.id,
      spp_siswa_ids: billIdsSnapshot,
      amount_paid: amountSnapshot,
      payer_name: studentSnapshot.name,
      payment_method: 'cash',
      exact_cash_payment: true,
    });

    if (!paymentContextIsCurrent()) return;

    const result: SppPaymentResponse['data'] = response.data;
    paymentSucceeded = true;
    invoiceId = Number(result?.invoice_id) || null;
    clearSelection();
    billsNeedRefresh.value = true;
    paymentSuccessMessage.value = result?.invoice_number
      ? `Pembayaran ${result.invoice_number} berhasil disimpan.`
      : 'Pembayaran berhasil disimpan.';
    displayNotification('Pembayaran berhasil diproses.', 'success');

    if (invoiceId) {
      openReceipt(invoiceId);
    } else {
      paymentWarningTitle.value = 'Pembayaran berhasil, kwitansi belum dapat dibuka';
      paymentWarning.value =
        'Pembayaran berhasil, tetapi ID kwitansi tidak tersedia. Buka detail transaksi hari ini untuk mencetak ulang.';
    }
  } catch (error: any) {
    if (!paymentContextIsCurrent()) return;

    const hasServerResponse = Boolean(error?.response);
    if (!hasServerResponse) {
      paymentUncertain.value = true;
      billsNeedRefresh.value = true;
      paymentWarningTitle.value = 'Status pembayaran belum pasti';
      paymentWarning.value =
        'Koneksi terputus dan status pembayaran belum dapat dipastikan. Jangan ulangi Bayar; periksa transaksi hari ini lalu muat ulang tagihan.';
      displayNotification(
        'Status pembayaran belum dapat dipastikan. Periksa transaksi hari ini.',
        'warning',
      );
    } else {
      const message = requestErrorMessage(error, 'Gagal memproses pembayaran.');
      billsNeedRefresh.value = true;
      paymentWarningTitle.value = 'Pembayaran belum selesai diproses';
      paymentWarning.value = `${message} Muat ulang tagihan sebelum mencoba lagi.`;
      displayNotification(message, 'error');
    }
  } finally {
    paymentRequestActive.value = false;
    isPaying.value = false;
  }

  if (paymentSucceeded) {
    await Promise.allSettled([refreshSelectedStudent(), fetchData(searchQuery.value)]);
  }
};

const fetchData = async (keyword?: string | Event) => {
  if (typeof keyword === 'string') {
    searchQuery.value = keyword;
  }

  const requestId = ++tableRequestVersion.value;
  isLoading.value = true;
  try {
    const response = await pembayaranSppService.getTodayTransactions(searchQuery.value);
    if (requestId !== tableRequestVersion.value) return;
    dataRiwayat.value = response.data;
  } catch (error) {
    if (requestId !== tableRequestVersion.value) return;
    console.error('Gagal mengambil data transaksi hari ini:', error);
    displayNotification('Gagal memuat data transaksi', 'error');
  } finally {
    if (requestId === tableRequestVersion.value) {
      isLoading.value = false;
    }
  }
};

watch(
  () => sekolahStore.uuid,
  (nextUuid, previousUuid) => {
    if (!previousUuid || nextUuid === previousUuid) return;
    schoolContextVersion += 1;
    nisInput.value = '';
    resetWorkspace();
    dataRiwayat.value = [];
    void fetchData();
  },
  { flush: 'sync' },
);

onMounted(() => {
  void fetchData();
});

onBeforeUnmount(() => {
  componentActive = false;
  lookupVersion += 1;
  tableRequestVersion.value += 1;
  abortLookup();
});
</script>

<template>
  <div class="mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 lg:px-8">
    <header class="mb-6">
      <p class="text-[11px] font-black uppercase tracking-[0.24em] school-theme-accent">
        Kasir SPP
      </p>
      <h1
        class="mt-2 text-2xl font-black uppercase tracking-tight school-theme-accent dark:text-white sm:text-3xl"
      >
        Pembayaran SPP
      </h1>
      <p class="mt-1 max-w-3xl text-sm text-gray-500">
        Masukkan NIS lengkap, pilih tagihan yang dibayar, lalu cetak kwitansi dari transaksi yang
        tersimpan.
      </p>
    </header>

    <section
      class="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
      aria-labelledby="lookup-title"
    >
      <div class="border-b border-gray-100 bg-slate-50/70 px-4 py-4 sm:px-6">
        <h2 id="lookup-title" class="text-base font-bold text-slate-900">
          Cari siswa berdasarkan NIS
        </h2>
        <p class="mt-0.5 text-xs text-slate-500">
          NIS dicari secara persis pada sekolah aktif. Nol di depan tetap dipertahankan.
        </p>
      </div>

      <form
        class="grid gap-3 p-4 sm:p-6 md:grid-cols-[minmax(0,1fr)_auto]"
        @submit.prevent="handleLookup"
      >
        <div>
          <label for="nis-siswa" class="mb-1.5 block text-sm font-bold text-slate-700">NIS</label>
          <div class="relative">
            <IconSearch
              size="18"
              class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              id="nis-siswa"
              v-model="nisInput"
              type="text"
              autocomplete="off"
              spellcheck="false"
              :disabled="isPaying"
              class="h-11 w-full rounded-xl border border-gray-300 bg-white pl-10 pr-3 text-sm font-medium text-slate-900 outline-none transition focus:border-slate-600 focus:ring-4 focus:ring-slate-200 disabled:cursor-not-allowed disabled:bg-gray-100"
              placeholder="Contoh: 00123"
            />
          </div>
        </div>
        <button
          type="submit"
          :disabled="isPaying"
          class="mt-auto inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--school-secondary,#0f2155)] px-6 text-sm font-bold text-white transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-slate-700 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:min-w-[120px]"
        >
          <span
            v-if="isSearching"
            class="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
          ></span>
          <IconSearch v-else size="17" />
          {{ isSearching ? 'Mencari...' : 'Cari' }}
        </button>
      </form>
    </section>

    <div class="mt-4 space-y-3" aria-live="polite">
      <div
        v-if="searchError"
        class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800"
        role="alert"
      >
        {{ searchError }}
      </div>
      <div
        v-if="paymentSuccessMessage"
        class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800"
      >
        {{ paymentSuccessMessage }}
      </div>
      <div
        v-if="paymentWarning"
        class="rounded-xl border px-4 py-3 text-sm"
        :class="
          paymentUncertain
            ? 'border-amber-300 bg-amber-50 text-amber-950'
            : paymentSuccessMessage
              ? 'border-amber-300 bg-amber-50 text-amber-950'
              : 'border-rose-200 bg-rose-50 text-rose-900'
        "
        role="alert"
      >
        <p class="font-bold">
          {{
            paymentWarningTitle ||
            (paymentUncertain ? 'Status pembayaran belum pasti' : 'Pembayaran belum selesai')
          }}
        </p>
        <p class="mt-1">{{ paymentWarning }}</p>
      </div>
    </div>

    <div
      v-if="isSearching && !selectedStudent"
      class="mt-5 flex min-h-56 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center"
      aria-busy="true"
    >
      <div
        class="h-10 w-10 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"
      ></div>
      <p class="mt-4 text-sm font-semibold text-slate-600">Mencari data siswa dan tagihan...</p>
    </div>

    <div v-else-if="selectedStudent" class="mt-5 grid grid-cols-1 items-start gap-5 lg:grid-cols-5">
      <aside class="space-y-4 lg:col-span-2">
        <section
          class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
          aria-labelledby="student-profile-title"
        >
          <div class="flex items-center gap-4">
            <div
              class="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[var(--school-secondary,#0f2155)] text-xl font-black text-white"
            >
              <img
                v-if="selectedStudentPhoto && !studentPhotoFailed"
                :src="selectedStudentPhoto"
                :alt="`Foto ${selectedStudent.name}`"
                class="h-full w-full object-cover"
                @error="studentPhotoFailed = true"
              />
              <span v-else aria-hidden="true">{{ selectedStudentInitial }}</span>
            </div>
            <div class="min-w-0">
              <p class="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
                Profil siswa
              </p>
              <h2 id="student-profile-title" class="truncate text-lg font-black text-slate-900">
                {{ selectedStudent.name }}
              </h2>
            </div>
          </div>

          <dl class="mt-5 grid grid-cols-1 gap-3">
            <div class="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <dt class="text-[10px] font-bold uppercase tracking-wider text-slate-400">NIS</dt>
              <dd class="mt-1 font-mono text-sm font-bold text-slate-800">
                {{ selectedStudent.nis || '-' }}
              </dd>
            </div>
            <div class="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <dt class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Kelas</dt>
              <dd class="mt-1 text-sm font-bold text-slate-800">{{ selectedStudentClass }}</dd>
            </div>
          </dl>
        </section>

        <section class="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-950">
          <div class="flex items-start gap-3">
            <div
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white"
            >
              <IconCash size="20" />
            </div>
            <div>
              <h3 class="text-sm font-black">Pembayaran tunai, uang pas</h3>
              <p class="mt-1 text-xs leading-relaxed text-emerald-800">
                Nominal mengikuti total tagihan terpilih. Tidak ada PIN atau input uang fisik.
              </p>
            </div>
          </div>
        </section>
      </aside>

      <section
        class="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm lg:col-span-3"
        aria-labelledby="bill-selection-title"
        :aria-busy="isRefreshingBills"
      >
        <div
          class="flex flex-col gap-3 border-b border-gray-100 bg-slate-50/70 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
        >
          <div>
            <h2 id="bill-selection-title" class="text-base font-black text-slate-900">
              Tagihan SPP belum lunas
            </h2>
            <p class="mt-0.5 text-xs text-slate-500">
              Pilih satu atau beberapa periode pembayaran.
            </p>
          </div>
          <label
            v-if="bills.length > 0"
            class="inline-flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-xs font-bold text-slate-600 focus-within:ring-2 focus-within:ring-slate-400"
          >
            <input
              type="checkbox"
              :checked="isAllSelected"
              :indeterminate="hasPartialSelection"
              :disabled="isPaying || billsNeedRefresh"
              class="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 disabled:cursor-not-allowed"
              @change="selectAll(($event.target as HTMLInputElement).checked)"
            />
            Pilih Semua
          </label>
        </div>

        <div v-if="isRefreshingBills" class="h-1 overflow-hidden bg-indigo-100">
          <div class="h-full w-1/2 animate-pulse bg-indigo-600"></div>
        </div>

        <div class="p-4 sm:p-6">
          <div
            v-if="billsNeedRefresh"
            class="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"
          >
            <p class="font-bold">Tagihan perlu dimuat ulang.</p>
            <p class="mt-1 text-xs">
              Pembayaran dikunci sampai daftar terbaru tersedia. Ini tidak akan membuat transaksi
              baru.
            </p>
            <button
              type="button"
              class="mt-3 inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-bold hover:bg-amber-100 focus:outline-none focus:ring-2 focus:ring-amber-500 disabled:opacity-50"
              :disabled="isRefreshingBills || isPaying"
              @click="refreshSelectedStudent"
            >
              <IconRefresh size="15" />
              Muat ulang tagihan
            </button>
          </div>

          <div
            v-if="!isRefreshingBills && bills.length === 0"
            class="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-10 text-center"
          >
            <IconReceipt2 size="30" class="mx-auto text-slate-400" />
            <p class="mt-3 text-sm font-bold text-slate-700">Tidak ada tagihan SPP belum lunas.</p>
            <p class="mt-1 text-xs text-slate-500">
              Status ini hanya mencakup tagihan yang saat ini tercatat pada sistem.
            </p>
          </div>

          <div v-else class="space-y-2.5">
            <label
              v-for="bill in bills"
              :key="bill.id"
              class="flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition focus-within:ring-2 focus-within:ring-indigo-500 focus-within:ring-offset-1"
              :class="
                selectedBillIds.includes(bill.id)
                  ? 'border-indigo-300 bg-indigo-50/70'
                  : 'border-slate-200 bg-white hover:border-indigo-200 hover:bg-slate-50'
              "
            >
              <input
                type="checkbox"
                :checked="selectedBillIds.includes(bill.id)"
                :disabled="isPaying || billsNeedRefresh"
                class="h-5 w-5 shrink-0 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 disabled:cursor-not-allowed"
                @change="toggleBill(bill.id)"
              />
              <span class="min-w-0 flex-1">
                <span class="block text-sm font-black text-slate-800">
                  SPP {{ formatSppPeriod(bill.billing_month, bill.billing_year) }}
                </span>
                <span class="mt-0.5 block text-[11px] text-slate-500">
                  {{ bill.installment_info?.description || 'Tagihan SPP bulanan' }}
                </span>
              </span>
              <span class="shrink-0 text-sm font-black text-slate-900">
                {{ formatRupiah(bill.amount_billed) }}
              </span>
            </label>
          </div>

          <div class="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div class="flex items-start justify-between gap-4">
              <div>
                <p class="text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
                  Total pembayaran
                </p>
                <p class="mt-1 text-2xl font-black text-slate-900">
                  {{ formatRupiah(totalPayment) }}
                </p>
                <p class="mt-1 text-xs font-semibold text-slate-500">
                  {{ selectedBillCount }} periode dipilih · Tunai · Uang pas · Kembalian Rp 0
                </p>
              </div>
              <span
                class="shrink-0 rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-emerald-700"
              >
                Tanpa PIN
              </span>
            </div>

            <button
              type="button"
              :disabled="!canPay"
              class="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--school-secondary,#0f2155)] px-5 py-3 text-sm font-black text-white transition hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-slate-700 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
              @click="processPayment"
            >
              <span
                v-if="isPaying || paymentRequestActive"
                class="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent"
              ></span>
              <IconCash v-else size="18" />
              {{
                isPaying
                  ? 'Memproses pembayaran...'
                  : paymentRequestActive
                    ? 'Menunggu transaksi sebelumnya...'
                    : 'Bayar'
              }}
            </button>
          </div>
        </div>
      </section>
    </div>

    <section
      v-else
      class="mt-5 flex min-h-52 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center"
    >
      <div
        class="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400"
      >
        <IconUser size="28" />
      </div>
      <h2 class="mt-4 text-base font-bold text-slate-700">Belum ada siswa dipilih</h2>
      <p class="mt-1 max-w-md text-sm text-slate-500">
        Masukkan NIS lengkap di atas. Profil siswa dan tagihan belum lunas akan tampil di sini.
      </p>
    </section>

    <section class="mt-8" aria-labelledby="today-transactions-title">
      <div class="mb-3">
        <h2 id="today-transactions-title" class="text-lg font-black text-slate-900">
          Transaksi SPP hari ini
        </h2>
        <p class="text-xs text-slate-500">
          Buka detail untuk melihat atau mencetak ulang kwitansi tanpa membuat pembayaran baru.
        </p>
      </div>

      <BaseTable
        :columns="tableColumns"
        :data="dataRiwayat"
        :loading="isLoading"
        :show-add="false"
        :show-search="true"
        :show-numbering="false"
        search-placeholder="Cari nama siswa, NIS, pembayar, atau no. transaksi..."
        @search="fetchData($event)"
      >
        <template #cell-invoice="{ row }">
          <div class="flex flex-col py-2">
            <span class="text-sm font-bold text-gray-900">{{ row.invoice_number || '-' }}</span>
            <span class="mt-0.5 mb-1 text-xs text-gray-500" :title="row.description">
              {{ row.description || '-' }}
            </span>
            <div class="mt-1 flex flex-wrap gap-1">
              <span
                v-for="(month, idx) in row.months"
                :key="idx"
                class="inline-block rounded border border-indigo-100 bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-600"
              >
                {{ formatSppPeriod(month.billing_month, month.billing_year) }}
              </span>
            </div>
          </div>
        </template>

        <template #cell-siswa="{ row }">
          <div class="flex flex-col py-2">
            <span class="text-sm font-bold text-gray-900">{{ row.siswa?.name || '-' }}</span>
            <span class="mt-0.5 text-xs text-gray-500">NIS: {{ row.siswa?.nis || '-' }}</span>
          </div>
        </template>

        <template #cell-pembayar="{ row }">
          <span class="text-sm font-medium text-gray-700">{{ row.payer_name || '-' }}</span>
        </template>

        <template #cell-amount_paid="{ row }">
          <div class="flex flex-col py-2">
            <span class="text-sm font-bold text-indigo-700">{{
              formatRupiah(row.amount_paid)
            }}</span>
            <span class="mt-0.5 text-xs text-gray-500">
              Total tagihan: {{ formatRupiah(row.total_billed) }}
            </span>
          </div>
        </template>

        <template #cell-waktu="{ row }">
          <span class="text-sm font-medium text-gray-700">{{ row.paid_at }}</span>
        </template>

        <template #cell-penerima="{ row }">
          <span class="text-sm font-medium text-gray-700">{{ row.received_by?.name || '-' }}</span>
        </template>

        <template #row-actions="{ row }">
          <LightButton title="Detail Transaksi" @click="openDetailModal(row)">
            <IconEye size="16" />
          </LightButton>
        </template>
      </BaseTable>
    </section>

    <DetailTransaksiFormModal
      :show="isDetailModalOpen"
      :id="selectedRowId"
      @close="isDetailModalOpen = false"
      @open-receipt="handleOpenReceiptFromDetail"
    />

    <KwitansiSppModal :show="isReceiptOpen" :invoice-id="receiptInvoiceId" @close="closeReceipt" />
  </div>
</template>
