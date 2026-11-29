<script setup lang="ts">
import {
  subscriptionPaymentsService,
  type PaymentFilters,
  type PaymentMethod,
  type PaymentStatus,
  type SchoolOption,
  type SubscriptionPayment,
} from '@/service/administrator/subscriptionPayments';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import SubscriptionPaymentDetailModal from './components/SubscriptionPaymentDetailModal.vue';
import SubscriptionPaymentFormModal from './components/SubscriptionPaymentFormModal.vue';
import BaseTable, { type TableColumn } from '@/components/Table/BaseTable.vue';

const payments = ref<SubscriptionPayment[]>([]);
const summary = ref<any>(null);
const schools = ref<SchoolOption[]>([]);
const total = ref(0);
const isLoading = ref(true);
const loadError = ref('');
const notice = ref('');
const filters = ref<PaymentFilters>({
  search: '',
  sekolahId: undefined as any,
  from: '',
  until: '',
  method: '',
  status: '',
  page: 1,
  limit: 10,
});
const showForm = ref(false);
const selected = ref<SubscriptionPayment | null>(null);
const showDetail = ref(false);
const initialSchoolId = ref<number | null>(null);
const showAdjustment = ref(false);
const adjustment = ref({
  sekolahId: '' as number | '',
  durationMonths: 1,
  reason: '',
});
const isAdjusting = ref(false);
const adjustmentError = ref('');
let requestSequence = 0;
let pendingSchoolId: number | null = null;

const totalPages = computed(() =>
  Math.max(1, Math.ceil(total.value / filters.value.limit)),
);
const columns: TableColumn[] = [
  { key: 'transactionNumber', label: 'No transaksi' },
  { key: 'schoolName', label: 'Sekolah' },
  { key: 'paidAt', label: 'Dibayar pada' },
  { key: 'durationMonths', label: 'Durasi' },
  { key: 'amount', label: 'Nominal' },
  { key: 'method', label: 'Metode' },
  { key: 'status', label: 'Status' },
  { key: 'detail', label: 'Detail' },
];
const tablePagination = computed(() => ({
  currentPage: filters.value.page,
  totalPages: totalPages.value,
  totalRow: total.value,
  perPage: filters.value.limit,
}));

const fetchData = async (preserve = false) => {
  const sequence = ++requestSequence;
  if (!preserve) payments.value = [];
  isLoading.value = true;
  loadError.value = '';
  try {
    const [list, card, options] = await Promise.all([
      subscriptionPaymentsService.list(filters.value),
      subscriptionPaymentsService.summary(),
      schools.value.length
        ? Promise.resolve(schools.value)
        : subscriptionPaymentsService.schools(),
    ]);
    if (sequence !== requestSequence) return;
    payments.value = list.list;
    total.value = list.total;
    summary.value = card;
    schools.value = options;
  } catch (error) {
    if (sequence !== requestSequence) return;
    loadError.value = messageOf(
      error,
      'Riwayat pembayaran gagal dimuat. Periksa koneksi lalu coba lagi.',
    );
  } finally {
    if (sequence === requestSequence) isLoading.value = false;
  }
};

const applyFilters = () => {
  filters.value.page = 1;
  void fetchData();
};

const resetFilters = () => {
  filters.value = {
    search: '',
    sekolahId: undefined as any,
    from: '',
    until: '',
    method: '',
    status: '',
    page: 1,
    limit: 10,
  };
  void fetchData();
};

const goPage = (page: number) => {
  if (
    !Number.isInteger(page) ||
    page < 1 ||
    page > totalPages.value ||
    page === filters.value.page
  ) {
    return;
  }
  filters.value.page = page;
  void fetchData();
};

const openDetail = (payment: SubscriptionPayment) => {
  selected.value = payment;
  showDetail.value = true;
};

const onSaved = (payment: SubscriptionPayment, warning?: string) => {
  showForm.value = false;
  notice.value =
    warning || `Pembayaran ${payment.transactionNumber} dicatat sebagai pending.`;
  void fetchData(true);
};

const onPaymentChanged = () => {
  notice.value = 'Status pembayaran diperbarui.';
  void fetchData(true);
};

const submitAdjustment = async () => {
  if (
    !Number(adjustment.value.sekolahId) ||
    !adjustment.value.reason.trim() ||
    isAdjusting.value
  ) {
    adjustmentError.value =
      'Pilih sekolah, durasi, dan isi alasan penyesuaian.';
    return;
  }
  isAdjusting.value = true;
  adjustmentError.value = '';
  try {
    await subscriptionPaymentsService.adjust({
      sekolahId: Number(adjustment.value.sekolahId),
      durationMonths: Number(adjustment.value.durationMonths),
      reason: adjustment.value.reason.trim(),
    });
    showAdjustment.value = false;
    adjustment.value = {
      sekolahId: '',
      durationMonths: 1,
      reason: '',
    };
    notice.value = 'Penyesuaian langganan berhasil disimpan tanpa transaksi pembayaran.';
    void fetchData(true);
  } catch (error) {
    adjustmentError.value = messageOf(
      error,
      'Penyesuaian langganan gagal disimpan.',
    );
  } finally {
    isAdjusting.value = false;
  }
};

const handleExternalSchool = (event: Event) => {
  const value = Number((event as CustomEvent<{ schoolId?: number }>).detail?.schoolId);
  if (Number.isSafeInteger(value) && value > 0) {
    pendingSchoolId = value;
    openCreate(value);
  }
};

const openCreate = (schoolId?: number) => {
  initialSchoolId.value =
    schoolId ?? pendingSchoolId ?? filters.value.sekolahId ?? null;
  showForm.value = true;
};

onMounted(() => {
  const stored = Number(sessionStorage.getItem('pendingPaymentSchoolId'));
  if (Number.isSafeInteger(stored) && stored > 0) {
    pendingSchoolId = stored;
    sessionStorage.removeItem('pendingPaymentSchoolId');
  }
  window.addEventListener('selanga:open-payment', handleExternalSchool);
  void fetchData();
});

onBeforeUnmount(() => {
  requestSequence += 1;
  window.removeEventListener('selanga:open-payment', handleExternalSchool);
});

function money(value: string | number | null | undefined) {
  if (value == null) return '—';
  try {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(BigInt(String(value)));
  } catch {
    return String(value);
  }
}
function dateTime(value: string) {
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}
function statusLabel(status: PaymentStatus) {
  return status === 'CONFIRMED'
    ? 'Terkonfirmasi'
    : status === 'CANCELLED'
      ? 'Dibatalkan'
      : 'Pending';
}
function messageOf(error: unknown, fallback: string) {
  const candidate = error as {
    response?: { data?: { message?: string | string[] } };
  };
  const message = candidate.response?.data?.message;
  return Array.isArray(message) ? message.join(' ') : message || fallback;
}
</script>

<template>
  <div class="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
    <header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 class="text-3xl font-black tracking-tight text-seulanga-navy dark:text-white">
          Riwayat Pembayaran Langganan
        </h1>
        <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Pencatatan pembayaran manual dan status perpanjangan sekolah.
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button
          type="button"
          class="secondary-action"
          @click="
            showAdjustment = true;
            adjustmentError = '';
          "
        >
          Penyesuaian Langganan
        </button>
        <button type="button" class="primary-action" @click="openCreate()">
          Catat Pembayaran
        </button>
      </div>
    </header>

    <p v-if="notice" class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
      {{ notice }}
    </p>
    <p v-if="loadError" role="alert" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
      {{ loadError }}
      <button type="button" class="ml-2 font-bold underline" @click="fetchData()">Coba lagi</button>
    </p>

    <section v-if="summary" class="grid gap-3 sm:grid-cols-3" aria-label="Ringkasan pembayaran bulan berjalan">
      <article class="summary-card">
        <p>Total diterima</p>
        <strong>{{ money(summary.totalAmount) }}</strong>
      </article>
      <article class="summary-card">
        <p>Jumlah transaksi</p>
        <strong>{{ summary.transactionCount }}</strong>
      </article>
      <article class="summary-card">
        <p>Sekolah membayar</p>
        <strong>{{ summary.distinctSchools }}</strong>
      </article>
    </section>
    <p v-if="summary" class="-mt-3 text-xs text-gray-500">
      Bulan berjalan berdasarkan paid_at dan status confirmed · {{ summary.timezone }}
    </p>

    <form class="grid gap-3 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 sm:grid-cols-2 lg:grid-cols-6" @submit.prevent="applyFilters">
      <label class="filter-field sm:col-span-2">
        <span>Pencarian</span>
        <input v-model="filters.search" placeholder="Nomor atau nama sekolah" />
      </label>
      <label class="filter-field">
        <span>Sekolah</span>
        <select v-model.number="filters.sekolahId">
          <option :value="undefined">Semua</option>
          <option v-for="school in schools" :key="school.id" :value="school.id">{{ school.name || `#${school.id}` }}</option>
        </select>
      </label>
      <label class="filter-field">
        <span>Status</span>
        <select v-model="filters.status">
          <option value="">Semua</option>
          <option value="PENDING_CONFIRMATION">Pending</option>
          <option value="CONFIRMED">Terkonfirmasi</option>
          <option value="CANCELLED">Dibatalkan</option>
        </select>
      </label>
      <label class="filter-field">
        <span>Metode</span>
        <select v-model="filters.method">
          <option value="">Semua</option>
          <option value="BANK_TRANSFER">Transfer</option>
          <option value="CASH">Tunai</option>
        </select>
      </label>
      <label class="filter-field">
        <span>Dari tanggal</span>
        <input v-model="filters.from" type="date" />
      </label>
      <label class="filter-field">
        <span>Sampai sebelum</span>
        <input v-model="filters.until" type="date" />
      </label>
      <div class="flex items-end gap-2 sm:col-span-2 lg:col-span-6">
        <button type="submit" class="primary-action">Terapkan</button>
        <button type="button" class="secondary-action" @click="resetFilters">Reset</button>
        <button type="button" class="secondary-action" @click="fetchData(true)">Muat Ulang</button>
      </div>
    </form>

    <BaseTable
      :columns="columns"
      :data="payments"
      :loading="isLoading"
      row-key="id"
      :show-add="false"
      :show-search="false"
      :show-numbering="false"
      :show-actions="false"
      :with-pagination="true"
      :pagination="tablePagination"
      @page-change="goPage"
    >
      <template #cell-transactionNumber="{ row }">
        <span class="font-mono text-xs">{{ row.transactionNumber }}</span>
      </template>
      <template #cell-schoolName="{ row }">
        <span class="font-semibold">{{ row.schoolName || `#${row.schoolId}` }}</span>
      </template>
      <template #cell-paidAt="{ row }">{{ dateTime(row.paidAt) }}</template>
      <template #cell-durationMonths="{ row }">{{ row.durationMonths }} bulan</template>
      <template #cell-amount="{ row }"><strong>{{ money(row.amount) }}</strong></template>
      <template #cell-method="{ row }">{{ row.method === 'CASH' ? 'Tunai' : 'Transfer' }}</template>
      <template #cell-status="{ row }">
        <span class="status" :class="row.status.toLowerCase()">{{ statusLabel(row.status) }}</span>
      </template>
      <template #cell-detail="{ row }">
        <button type="button" class="font-bold text-seulanga-blue underline" @click="openDetail(row)">Lihat</button>
      </template>
      <template #empty>
        <p class="empty-state-title">Belum ada pembayaran yang cocok.</p>
        <p class="empty-state-desc">Riwayat kosong tidak berarti sekolah pernah membayar.</p>
      </template>
    </BaseTable>

    <SubscriptionPaymentFormModal
      :open="showForm"
      :schools="schools"
      :initial-school-id="initialSchoolId"
      @close="showForm = false"
      @saved="onSaved"
    />
    <SubscriptionPaymentDetailModal
      :open="showDetail"
      :payment="selected"
      @close="showDetail = false"
      @changed="onPaymentChanged"
    />

    <Teleport to="body">
      <div
        v-if="showAdjustment"
        class="fixed inset-0 z-[90] flex items-center justify-center bg-gray-950/60 p-3"
        @mousedown.self="!isAdjusting && (showAdjustment = false)"
      >
        <form
          class="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl dark:bg-gray-900"
          @submit.prevent="submitAdjustment"
        >
          <div class="mb-4 flex items-start justify-between gap-4">
            <div>
              <h2 class="text-xl font-black text-seulanga-navy dark:text-white">
                Penyesuaian Langganan
              </h2>
              <p class="mt-1 text-sm text-gray-500">
                Tidak membuat penerimaan pembayaran. Alasan wajib diisi dan perubahan dicatat dalam ledger.
              </p>
            </div>
            <button
              type="button"
              class="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
              aria-label="Tutup penyesuaian langganan"
              @click="showAdjustment = false"
            >
              <font-awesome-icon :icon="['fas', 'xmark']" />
            </button>
          </div>
          <p
            v-if="adjustmentError"
            role="alert"
            class="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700"
          >
            {{ adjustmentError }}
          </p>
          <div class="grid gap-3">
            <label class="filter-field">
              <span>Sekolah</span>
              <select v-model.number="adjustment.sekolahId" required>
                <option value="" disabled>Pilih sekolah</option>
                <option v-for="school in schools" :key="school.id" :value="school.id">
                  {{ school.name || `#${school.id}` }}
                </option>
              </select>
            </label>
            <label class="filter-field">
              <span>Durasi (bulan)</span>
              <input v-model.number="adjustment.durationMonths" type="number" min="1" max="120" required />
            </label>
            <label class="filter-field">
              <span>Alasan</span>
              <textarea v-model="adjustment.reason" maxlength="1000" rows="3" required />
            </label>
          </div>
          <div class="mt-5 flex justify-end gap-2">
            <button type="button" class="secondary-action" @click="showAdjustment = false">Batal</button>
            <button type="submit" class="primary-action" :disabled="isAdjusting">
              {{ isAdjusting ? 'Menyimpan...' : 'Simpan Penyesuaian' }}
            </button>
          </div>
        </form>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
.summary-card { @apply rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900; }
.summary-card p { @apply text-xs font-bold uppercase tracking-wide text-gray-500; }
.summary-card strong { @apply mt-2 block text-2xl font-black text-seulanga-navy dark:text-white; }
.filter-field { @apply grid gap-1 text-[11px] font-bold text-gray-600 dark:text-gray-300; }
.filter-field input, .filter-field select { @apply min-h-10 min-w-0 rounded-lg border border-gray-300 bg-white px-2 text-sm font-normal text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white; }
.primary-action { @apply min-h-10 rounded-xl bg-seulanga-navy px-4 py-2 text-sm font-bold text-white hover:bg-blue-900; }
.secondary-action { @apply min-h-10 rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-bold text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200; }
.status { @apply rounded-full px-2 py-1 text-xs font-bold; }
.status.pending_confirmation { @apply bg-amber-100 text-amber-800; }
.status.confirmed { @apply bg-emerald-100 text-emerald-800; }
.status.cancelled { @apply bg-rose-100 text-rose-800; }
</style>
