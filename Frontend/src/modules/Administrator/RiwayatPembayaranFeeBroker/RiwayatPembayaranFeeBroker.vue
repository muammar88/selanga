<script setup lang="ts">
import BaseModal from '@/components/Modal/Form.vue';
import BaseTable, { type TableColumn } from '@/components/Table/BaseTable.vue';
import { brokersService } from '@/service/administrator/brokers';
import {
  brokerFeesService,
  type BrokerFeePayment,
  type FeeAccrual,
} from '@/service/administrator/brokerFees';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

const columns: TableColumn[] = [
  { key: 'paymentNumber', label: 'Nomor pembayaran' },
  { key: 'paidAt', label: 'Tanggal' },
  { key: 'brokerName', label: 'Broker' },
  { key: 'amount', label: 'Nominal' },
  { key: 'method', label: 'Metode' },
  { key: 'reference', label: 'Referensi' },
  { key: 'status', label: 'Status' },
  { key: 'recordedByName', label: 'Pencatat' },
  { key: 'detail', label: 'Detail' },
];
const payments = ref<BrokerFeePayment[]>([]);
const accruals = ref<FeeAccrual[]>([]);
const selectedAccrualMap = ref<Record<string, FeeAccrual>>({});
const unpaidPage = ref(1);
const partialPage = ref(1);
const unpaidTotal = ref(0);
const partialTotal = ref(0);
const accrualLimit = 10;
const accrualLoading = ref(false);
const brokers = ref<Array<{
  id: number;
  name: string;
  isActive: boolean;
  outstanding: string;
}>>([]);
const summary = ref({ totalAmount: '0' });
const total = ref(0);
const page = ref(1);
const limit = 10;
const search = ref('');
const status = ref('');
const loading = ref(true);
const error = ref('');
const formError = ref('');
const showForm = ref(false);
const saving = ref(false);
const detail = ref<BrokerFeePayment | null>(null);
const showDetail = ref(false);
const detailError = ref('');
const voidReason = ref('');
const form = ref({
  brokerId: '' as number | '',
  paidAt: '',
  method: 'BANK_TRANSFER' as 'BANK_TRANSFER' | 'CASH',
  reference: '',
  note: '',
  requestKey: '',
  allocations: {} as Record<string, string>,
});
let sequence = 0;
let accrualSequence = 0;

const pagination = computed(() => ({
  currentPage: page.value,
  totalPages: Math.max(1, Math.ceil(total.value / limit)),
  totalRow: total.value,
  perPage: limit,
}));
const selectedAccruals = computed(() =>
  Object.values(selectedAccrualMap.value).filter(
    (accrual) => Number(form.value.allocations[accrual.id] || 0) > 0,
  ),
);
const unpaidPages = computed(() =>
  Math.max(1, Math.ceil(unpaidTotal.value / accrualLimit)),
);
const partialPages = computed(() =>
  Math.max(1, Math.ceil(partialTotal.value / accrualLimit)),
);
const accordionGroups = computed(() => [
  {
    status: 'BELUM_DIBAYAR' as const,
    label: 'Belum dibayar',
    rows: accruals.value.filter(
      (accrual) => accrual.balanceStatus === 'BELUM_DIBAYAR',
    ),
    page: unpaidPage.value,
    pages: unpaidPages.value,
    total: unpaidTotal.value,
  },
  {
    status: 'SEBAGIAN' as const,
    label: 'Dibayar sebagian',
    rows: accruals.value.filter(
      (accrual) => accrual.balanceStatus === 'SEBAGIAN',
    ),
    page: partialPage.value,
    pages: partialPages.value,
    total: partialTotal.value,
  },
]);
const allocationTotal = computed(() =>
  selectedAccruals.value.reduce(
    (sum, accrual) => sum + BigInt(form.value.allocations[accrual.id] || '0'),
    0n,
  ),
);

const load = async () => {
  const current = ++sequence;
  loading.value = true;
  error.value = '';
  try {
    const result = await brokerFeesService.payments({
      search: search.value || undefined,
      status: status.value || undefined,
      page: page.value,
      limit,
    });
    if (current !== sequence) return;
    payments.value = result.list;
    total.value = result.total;
    summary.value = result.summary;
  } catch (loadError) {
    if (current !== sequence) return;
    payments.value = [];
    total.value = 0;
    error.value = messageOf(loadError, 'Riwayat pembayaran fee gagal dimuat.');
  } finally {
    if (current === sequence) loading.value = false;
  }
};

const openForm = async () => {
  formError.value = '';
  form.value = {
    brokerId: '',
    paidAt: localDateTime(new Date()),
    method: 'BANK_TRANSFER',
    reference: '',
    note: '',
    requestKey: newRequestKey(),
    allocations: {},
  };
  accruals.value = [];
  selectedAccrualMap.value = {};
  unpaidPage.value = 1;
  partialPage.value = 1;
  unpaidTotal.value = 0;
  partialTotal.value = 0;
  accrualSequence += 1;
  try {
    brokers.value = await brokersService.options(undefined, true);
    showForm.value = true;
  } catch (loadError) {
    error.value = messageOf(loadError, 'Broker aktif gagal dimuat.');
  }
};
const changeBroker = async () => {
  form.value.allocations = {};
  selectedAccrualMap.value = {};
  unpaidPage.value = 1;
  partialPage.value = 1;
  unpaidTotal.value = 0;
  partialTotal.value = 0;
  if (!form.value.brokerId) {
    accruals.value = [];
    unpaidTotal.value = 0;
    partialTotal.value = 0;
    return;
  }
  await loadAccruals();
};
const loadAccruals = async () => {
  if (!form.value.brokerId) return;
  const current = ++accrualSequence;
  accrualLoading.value = true;
  formError.value = '';
  try {
    const [unpaid, partial] = await Promise.all([
      brokerFeesService.accruals({
        brokerId: Number(form.value.brokerId),
        balanceStatus: 'BELUM_DIBAYAR',
        page: unpaidPage.value,
        limit: accrualLimit,
      }),
      brokerFeesService.accruals({
        brokerId: Number(form.value.brokerId),
        balanceStatus: 'SEBAGIAN',
        page: partialPage.value,
        limit: accrualLimit,
      }),
    ]);
    if (current !== accrualSequence) return;
    accruals.value = [...unpaid.list, ...partial.list];
    unpaidTotal.value = unpaid.total;
    partialTotal.value = partial.total;
  } catch (loadError) {
    if (current === accrualSequence) {
      formError.value = messageOf(loadError, 'Hak fee broker gagal dimuat.');
    }
  } finally {
    if (current === accrualSequence) {
      accrualLoading.value = false;
    }
  }
};
const goAccrualPage = async (
  status: 'BELUM_DIBAYAR' | 'SEBAGIAN',
  next: number,
) => {
  const pages = status === 'BELUM_DIBAYAR' ? unpaidPages.value : partialPages.value;
  const current = status === 'BELUM_DIBAYAR' ? unpaidPage.value : partialPage.value;
  if (!Number.isInteger(next) || next < 1 || next > pages || next === current) {
    return;
  }
  if (status === 'BELUM_DIBAYAR') unpaidPage.value = next;
  else partialPage.value = next;
  await loadAccruals();
};
const setAllocation = (accrual: FeeAccrual, value: string) => {
  const normalized = value.replace(/[^\d]/g, '').slice(0, 18);
  if (!normalized) {
    delete form.value.allocations[accrual.id];
    delete selectedAccrualMap.value[accrual.id];
    return;
  }
  form.value.allocations[accrual.id] = normalized;
  selectedAccrualMap.value[accrual.id] = accrual;
};
const submit = async () => {
  if (saving.value) return;
  formError.value = '';
  if (!form.value.brokerId || selectedAccruals.value.length === 0) {
    formError.value = 'Pilih broker dan minimal satu hak fee.';
    return;
  }
  if (allocationTotal.value <= 0n) {
    formError.value = 'Total alokasi harus lebih dari nol.';
    return;
  }
  saving.value = true;
  try {
    await brokerFeesService.createPayment({
      brokerId: Number(form.value.brokerId),
      amount: allocationTotal.value.toString(),
      paidAt: new Date(form.value.paidAt).toISOString(),
      method: form.value.method,
      reference: form.value.reference.trim() || undefined,
      note: form.value.note.trim() || undefined,
      requestKey: form.value.requestKey,
      allocations: selectedAccruals.value.map((accrual) => ({
        accrualId: accrual.id,
        amount: form.value.allocations[accrual.id],
      })),
    });
    showForm.value = false;
    await load();
  } catch (saveError) {
    formError.value = messageOf(saveError, 'Pembayaran fee gagal dicatat.');
  } finally {
    saving.value = false;
  }
};
const openDetail = async (payment: BrokerFeePayment) => {
  detail.value = payment;
  detailError.value = '';
  voidReason.value = '';
  showDetail.value = true;
  try {
    detail.value = await brokerFeesService.payment(payment.id);
  } catch (loadError) {
    detailError.value = messageOf(loadError, 'Detail payout gagal dimuat.');
  }
};
const voidPayment = async () => {
  if (!detail.value || !voidReason.value.trim() || saving.value) return;
  saving.value = true;
  detailError.value = '';
  try {
    detail.value = await brokerFeesService.void(detail.value.id, voidReason.value.trim());
    await load();
  } catch (voidError) {
    detailError.value = messageOf(voidError, 'Pembayaran fee gagal di-void.');
  } finally {
    saving.value = false;
  }
};
const applyFilters = () => {
  page.value = 1;
  void load();
};
const goPage = (next: number) => {
  if (!Number.isInteger(next) || next < 1 || next > pagination.value.totalPages || next === page.value) return;
  page.value = next;
  void load();
};
const money = (value?: string) => {
  try { return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(BigInt(value || '0')); }
  catch { return value || 'Rp0'; }
};
const dateTime = (value: string) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
const localDateTime = (value: Date) => {
  const local = new Date(value.getTime() - value.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
};
const newRequestKey = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? `broker-fee-${crypto.randomUUID()}`
    : `broker-fee-${Date.now()}-${Math.random().toString(36).slice(2)}`;
function messageOf(errorValue: unknown, fallback: string) {
  const message = (errorValue as { response?: { data?: { message?: string | string[] } } })
    .response?.data?.message;
  return Array.isArray(message) ? message.join(' ') : message || fallback;
}
onMounted(load);
onBeforeUnmount(() => { sequence += 1; });
</script>

<template>
  <div class="space-y-5 px-4 py-6 sm:px-6 lg:px-8">
    <header class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 class="text-3xl font-black text-seulanga-navy dark:text-white">Riwayat Pembayaran Fee Broker</h1>
        <p class="mt-1 text-sm text-gray-500">Pencatatan pembayaran manual dan alokasi ke hak fee.</p>
      </div>
      <button type="button" class="primary-action" @click="openForm">Catat Pembayaran Fee</button>
    </header>
    <p v-if="error" role="alert" class="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
      {{ error }} <button type="button" class="font-bold underline" @click="load">Coba lagi</button>
    </p>
    <form class="flex flex-wrap items-end gap-2 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900" @submit.prevent="applyFilters">
      <label class="field min-w-[240px] flex-1">Pencarian<input v-model="search" placeholder="Nomor, broker, atau referensi" /></label>
      <label class="field">Status<select v-model="status"><option value="">Semua</option><option value="POSTED">Posted</option><option value="VOIDED">Voided</option></select></label>
      <button class="primary-action" type="submit">Terapkan</button>
    </form>
    <section class="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <p class="text-xs font-bold uppercase text-gray-500">Total nilai filter</p>
      <strong class="text-2xl text-seulanga-navy dark:text-white">{{ money(summary.totalAmount) }}</strong>
    </section>
    <BaseTable
      :columns="columns"
      :data="payments"
      :loading="loading"
      row-key="id"
      :pagination="pagination"
      :show-add="false"
      :show-search="false"
      :show-numbering="false"
      :show-actions="false"
      @page-change="goPage"
    >
      <template #cell-paymentNumber="{ row }"><span class="font-mono text-xs">{{ row.paymentNumber }}</span></template>
      <template #cell-paidAt="{ row }">{{ dateTime(row.paidAt) }}</template>
      <template #cell-brokerName="{ row }"><strong>{{ row.brokerName }}</strong></template>
      <template #cell-amount="{ row }"><strong>{{ money(row.amount) }}</strong></template>
      <template #cell-method="{ row }">{{ row.method === 'CASH' ? 'Tunai' : 'Transfer' }}</template>
      <template #cell-reference="{ row }">{{ row.reference || '—' }}</template>
      <template #cell-status="{ row }"><span class="rounded-full px-2 py-1 text-xs font-bold" :class="row.status === 'POSTED' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'">{{ row.status }}</span></template>
      <template #cell-recordedByName="{ row }">{{ row.recordedByName }}</template>
      <template #cell-detail="{ row }"><button type="button" class="font-bold text-seulanga-blue underline" @click="openDetail(row)">Lihat</button></template>
      <template #empty><p class="empty-state-title">Belum ada pembayaran fee.</p><p class="empty-state-desc">Pembayaran hanya mengalokasikan hak fee yang sudah tercatat.</p></template>
    </BaseTable>

    <BaseModal
      :show="showForm"
      title="Catat Pembayaran Fee Broker"
      :loading="saving"
      submit-label="Catat Pembayaran"
      @close="showForm = false"
      @cancel="showForm = false"
      @submit="submit"
    >
      <p v-if="formError" role="alert" class="mb-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{{ formError }}</p>
      <div class="grid gap-4 sm:grid-cols-2">
        <label class="field">Broker<select v-model.number="form.brokerId" required @change="changeBroker"><option value="" disabled>Pilih broker</option><option v-for="broker in brokers" :key="broker.id" :value="broker.id">{{ broker.name }}{{ broker.isActive ? '' : ` (arsip · sisa ${money(broker.outstanding)})` }}</option></select></label>
        <label class="field">Tanggal<input v-model="form.paidAt" type="datetime-local" required /></label>
        <label class="field">Metode<select v-model="form.method"><option value="BANK_TRANSFER">Transfer</option><option value="CASH">Tunai</option></select></label>
        <label class="field">Referensi<input v-model="form.reference" maxlength="120" /></label>
        <label class="field sm:col-span-2">Catatan<textarea v-model="form.note" rows="2" maxlength="1000" /></label>
      </div>
      <section class="mt-5 space-y-4">
        <div class="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 class="font-black">Pilih hak fee</h3>
            <p class="text-xs text-gray-500">
              {{ selectedAccruals.length }} hak fee dipilih. Pilihan tetap tersimpan ketika halaman berubah.
            </p>
          </div>
          <strong>Total alokasi: {{ money(allocationTotal.toString()) }}</strong>
        </div>
        <p v-if="!form.brokerId" class="text-sm text-gray-500">Pilih broker untuk memuat hak fee.</p>
        <p v-else-if="accrualLoading" class="text-sm text-gray-500">Memuat hak fee...</p>
        <template v-else>
          <section
            v-for="group in accordionGroups"
            :key="group.status"
            class="space-y-2 rounded-xl border border-gray-200 p-3"
          >
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h4 class="font-bold">{{ group.label }}</h4>
              <span class="text-xs text-gray-500">{{ group.total }} hak fee</span>
            </div>
            <p v-if="group.rows.length === 0" class="text-sm text-gray-500">
              Tidak ada hak fee pada status ini.
            </p>
            <label
              v-for="accrual in group.rows"
              :key="accrual.id"
              class="grid gap-2 rounded-xl border border-gray-100 p-3 sm:grid-cols-[1fr_170px]"
              :class="{
                'border-seulanga-blue bg-blue-50/40': selectedAccruals.some(
                  (selectedAccrual) => selectedAccrual.id === accrual.id,
                ),
              }"
            >
              <span>
                <strong>{{ accrual.schoolName || `#${accrual.schoolId}` }}</strong>
                <span class="block font-mono text-xs text-gray-500">{{ accrual.transactionNumber }}</span>
                <span class="block text-xs">
                  Hak {{ money(accrual.feeAmount) }} · Dibayar {{ money(accrual.paid) }} · Sisa {{ money(accrual.outstanding) }}
                </span>
              </span>
              <input
                :value="form.allocations[accrual.id] || ''"
                inputmode="numeric"
                maxlength="18"
                placeholder="Nominal alokasi"
                class="min-h-10 rounded-lg border border-gray-300 px-2"
                @input="setAllocation(accrual, ($event.target as HTMLInputElement).value)"
              />
            </label>
            <div class="flex flex-wrap items-center justify-end gap-2 pt-1">
              <button
                type="button"
                class="secondary-action"
                :disabled="group.page <= 1 || accrualLoading"
                @click="goAccrualPage(group.status, group.page - 1)"
              >
                Sebelumnya
              </button>
              <span class="text-xs font-bold">
                Halaman {{ group.page }} / {{ group.pages }}
              </span>
              <button
                type="button"
                class="secondary-action"
                :disabled="group.page >= group.pages || accrualLoading"
                @click="goAccrualPage(group.status, group.page + 1)"
              >
                Berikutnya
              </button>
            </div>
          </section>
        </template>
      </section>
    </BaseModal>

    <BaseModal
      :show="showDetail"
      title="Detail Pembayaran Fee"
      :hide-footer="true"
      @close="showDetail = false"
      @cancel="showDetail = false"
      @submit="showDetail = false"
    >
      <p v-if="detailError" role="alert" class="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{{ detailError }}</p>
      <template v-if="detail">
        <dl class="grid gap-3 rounded-xl bg-gray-50 p-4 text-sm sm:grid-cols-2">
          <div><dt class="detail-label">Nomor</dt><dd>{{ detail.paymentNumber }}</dd></div>
          <div><dt class="detail-label">Broker</dt><dd>{{ detail.brokerName }}</dd></div>
          <div><dt class="detail-label">Nominal</dt><dd>{{ money(detail.amount) }}</dd></div>
          <div><dt class="detail-label">Status</dt><dd>{{ detail.status }}</dd></div>
        </dl>
        <ul class="mt-4 divide-y divide-gray-100 rounded-xl border border-gray-200">
          <li v-for="allocation in detail.allocations ?? []" :key="allocation.accrualId" class="p-3 text-sm">
            <strong>{{ allocation.schoolName || 'Sekolah' }}</strong>
            <span class="block font-mono text-xs text-gray-500">{{ allocation.transactionNumber }}</span>
            <span>{{ money(allocation.amount) }}</span>
          </li>
        </ul>
        <div v-if="detail.status === 'POSTED'" class="mt-4 rounded-xl border border-rose-200 p-3">
          <label class="field">Alasan void<textarea v-model="voidReason" rows="2" maxlength="1000" /></label>
          <button type="button" class="danger-action mt-2" :disabled="!voidReason.trim() || saving" @click="voidPayment">Void Pembayaran</button>
        </div>
        <p v-else class="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">Void: {{ detail.voidReason || '—' }}</p>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.primary-action { @apply min-h-10 rounded-xl bg-seulanga-navy px-4 py-2 text-sm font-bold text-white disabled:opacity-50; }
.danger-action { @apply min-h-10 rounded-xl bg-rose-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50; }
.secondary-action { @apply min-h-9 rounded-lg border border-gray-300 bg-white px-3 py-1 text-xs font-bold text-gray-700 disabled:opacity-40; }
.field { @apply grid gap-1 text-[11px] font-bold text-gray-600 dark:text-gray-300; }
.field input, .field select, .field textarea { @apply min-h-10 rounded-lg border border-gray-300 bg-white px-2 text-sm font-normal text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white; }
.detail-label { @apply mb-1 text-[11px] font-bold uppercase tracking-wide text-gray-500; }
</style>
