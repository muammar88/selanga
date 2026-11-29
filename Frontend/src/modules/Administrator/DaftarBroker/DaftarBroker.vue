<script setup lang="ts">
import BaseTable, { type TableColumn } from '@/components/Table/BaseTable.vue';
import Confirmation from '@/components/Modal/Confirmation.vue';
import { useConfirmation } from '@/composables/useConfirmation';
import { brokersService, type Broker } from '@/service/administrator/brokers';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import BrokerFormModal from './components/BrokerFormModal.vue';

const columns: TableColumn[] = [
  { key: 'name', label: 'Nama' },
  { key: 'contact', label: 'Kontak' },
  { key: 'schools', label: 'Sekolah terkait' },
  { key: 'totalFee', label: 'Total hak fee' },
  { key: 'paid', label: 'Sudah dibayar' },
  { key: 'outstanding', label: 'Sisa' },
  { key: 'status', label: 'Status' },
];
const brokers = ref<Broker[]>([]);
const total = ref(0);
const page = ref(1);
const limit = 10;
const search = ref('');
const loading = ref(true);
const error = ref('');
const modalError = ref('');
const showModal = ref(false);
const selected = ref<Broker | null>(null);
const saving = ref(false);
let sequence = 0;
const { showConfirmDialog, confirmTitle, confirmMessage, displayConfirmation, confirm, cancel } =
  useConfirmation();
const pagination = computed(() => ({
  currentPage: page.value,
  totalPages: Math.max(1, Math.ceil(total.value / limit)),
  totalRow: total.value,
  perPage: limit,
}));
const load = async () => {
  const current = ++sequence;
  loading.value = true;
  error.value = '';
  try {
    const result = await brokersService.list({
      search: search.value || undefined,
      page: page.value,
      limit,
    });
    if (current !== sequence) return;
    brokers.value = result.list;
    total.value = result.total;
  } catch (loadError) {
    if (current !== sequence) return;
    brokers.value = [];
    total.value = 0;
    error.value = messageOf(loadError, 'Daftar broker gagal dimuat.');
  } finally {
    if (current === sequence) loading.value = false;
  }
};
const submit = async (payload: Parameters<typeof brokersService.create>[0]) => {
  if (saving.value) return;
  saving.value = true;
  modalError.value = '';
  try {
    if (selected.value) await brokersService.update(selected.value.id, payload);
    else await brokersService.create(payload);
    showModal.value = false;
    await load();
  } catch (saveError) {
    modalError.value = messageOf(saveError, 'Broker gagal disimpan.');
  } finally {
    saving.value = false;
  }
};
const archive = (broker: Broker) => {
  displayConfirmation(
    'Arsipkan broker?',
    `Broker <strong>${escapeHtml(broker.name)}</strong> hanya dapat diarsipkan jika tidak memiliki hubungan sekolah aktif. Riwayat fee tetap dipertahankan.`,
    async () => {
      try {
        await brokersService.archive(broker.id);
        await load();
      } catch (archiveError) {
        error.value = messageOf(archiveError, 'Broker gagal diarsipkan.');
      }
    },
    'Arsipkan',
    'danger',
  );
};
const applySearch = (value: string) => {
  search.value = value;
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
const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? character,
  );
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
    <header>
      <h1 class="text-3xl font-black text-seulanga-navy dark:text-white">Daftar Broker</h1>
      <p class="mt-1 text-sm text-gray-500">Tarif fee ditentukan per pasangan sekolah dan broker.</p>
    </header>
    <p v-if="error || modalError" role="alert" class="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
      {{ error || modalError }} <button v-if="error" type="button" class="font-bold underline" @click="load">Coba lagi</button>
    </p>
    <BaseTable
      :columns="columns"
      :data="brokers"
      :loading="loading"
      row-key="id"
      :pagination="pagination"
      add-label="Tambah Broker"
      search-placeholder="Cari nama, telepon, atau rekening..."
      @add="selected = null; modalError = ''; showModal = true"
      @search="applySearch"
      @page-change="goPage"
    >
      <template #cell-name="{ row }"><span class="font-bold">{{ row.name }}</span></template>
      <template #cell-contact="{ row }"><p>{{ row.phone || '—' }}</p><p class="text-xs text-gray-500">{{ row.bankName || 'Bank belum diisi' }}</p></template>
      <template #cell-schools="{ row }">
        <p>{{ row.relatedSchools.filter((item: any) => item.isActive).length }} hubungan aktif</p>
        <p class="max-w-[220px] truncate text-xs text-gray-500">{{ row.relatedSchools.filter((item: any) => item.isActive).map((item: any) => item.schoolName || `#${item.schoolId}`).join(', ') || 'Belum terhubung' }}</p>
      </template>
      <template #cell-totalFee="{ row }">{{ money(row.totalFee) }}</template>
      <template #cell-paid="{ row }">{{ money(row.paid) }}</template>
      <template #cell-outstanding="{ row }"><strong>{{ money(row.outstanding) }}</strong></template>
      <template #cell-status="{ row }"><span class="rounded-full px-2 py-1 text-xs font-bold" :class="row.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'">{{ row.isActive ? 'Aktif' : 'Arsip' }}</span></template>
      <template #row-actions="{ row }">
        <button type="button" class="font-bold text-amber-700" @click="selected = row; modalError = ''; showModal = true">Edit</button>
        <button v-if="row.isActive" type="button" class="font-bold text-rose-700" @click="archive(row)">Arsip</button>
      </template>
      <template #empty>
        <p class="empty-state-title">Belum ada broker.</p>
        <p class="empty-state-desc">Tambahkan broker lalu hubungkan tarif dari form sekolah.</p>
      </template>
    </BaseTable>
    <BrokerFormModal :show="showModal" :broker="selected" :loading="saving" :server-error="modalError" @close="showModal = false" @submit="submit" />
    <Confirmation :show-confirm-dialog="showConfirmDialog" :confirm-title="confirmTitle" :confirm-message="confirmMessage">
      <button type="button" class="secondary-action" @click="cancel">Batal</button>
      <button type="button" class="danger-action" @click="confirm">Arsipkan</button>
    </Confirmation>
  </div>
</template>

<style scoped>
.secondary-action { @apply min-h-10 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-bold; }
.danger-action { @apply min-h-10 rounded-lg bg-rose-600 px-4 py-2 text-sm font-bold text-white; }
</style>
