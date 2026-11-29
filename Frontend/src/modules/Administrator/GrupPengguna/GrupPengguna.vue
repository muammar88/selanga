<script setup lang="ts">
import BaseTable, { type TableColumn } from '@/components/Table/BaseTable.vue';
import Confirmation from '@/components/Modal/Confirmation.vue';
import { useConfirmation } from '@/composables/useConfirmation';
import {
  userGroupsService,
  type UserGroup,
} from '@/service/administrator/userGroups';
import type { Navigation } from '@/types/navigation';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import GrupPenggunaFormModal from './components/GrupPenggunaFormModal.vue';

const columns: TableColumn[] = [
  { key: 'name', label: 'Nama grup' },
  { key: 'description', label: 'Deskripsi' },
  { key: 'activeUserCount', label: 'Pengguna aktif' },
  { key: 'allowedTabCount', label: 'Tab diizinkan' },
];
const groups = ref<UserGroup[]>([]);
const accessOptions = ref<Navigation>([]);
const total = ref(0);
const page = ref(1);
const limit = 10;
const search = ref('');
const loading = ref(true);
const error = ref('');
const modalError = ref('');
const showModal = ref(false);
const selected = ref<UserGroup | null>(null);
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
    const result = await userGroupsService.list({
      search: search.value || undefined,
      page: page.value,
      limit,
    });
    if (current !== sequence) return;
    groups.value = result.list;
    total.value = result.total;
  } catch (loadError) {
    if (current !== sequence) return;
    groups.value = [];
    total.value = 0;
    error.value = messageOf(loadError, 'Grup pengguna gagal dimuat.');
  } finally {
    if (current === sequence) loading.value = false;
  }
};

const loadOptions = async () => {
  try {
    accessOptions.value = await userGroupsService.options();
  } catch (loadError) {
    modalError.value = messageOf(loadError, 'Katalog akses gagal dimuat.');
  }
};
const openCreate = () => {
  selected.value = null;
  modalError.value = '';
  showModal.value = true;
};
const openEdit = (group: UserGroup) => {
  selected.value = group;
  modalError.value = '';
  showModal.value = true;
};
const submit = async (payload: {
  name: string;
  description?: string;
  allowedTabPaths: string[];
}) => {
  if (saving.value) return;
  saving.value = true;
  modalError.value = '';
  try {
    if (selected.value) await userGroupsService.update(selected.value.id, payload);
    else await userGroupsService.create(payload);
    showModal.value = false;
    await load();
  } catch (saveError) {
    modalError.value = messageOf(saveError, 'Grup pengguna gagal disimpan.');
  } finally {
    saving.value = false;
  }
};
const remove = (group: UserGroup) => {
  const safeName = escapeHtml(group.name);
  displayConfirmation(
    'Hapus grup pengguna?',
    `Grup <strong>${safeName}</strong> hanya dapat dihapus jika tidak dirujuk akun, termasuk akun nonaktif.`,
    async () => {
      try {
        await userGroupsService.remove(group.id);
        if (groups.value.length === 1 && page.value > 1) page.value -= 1;
        await load();
      } catch (removeError) {
        error.value = messageOf(removeError, 'Grup pengguna gagal dihapus.');
      }
    },
    'Hapus grup',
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
const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? character,
  );
function messageOf(errorValue: unknown, fallback: string) {
  const message = (errorValue as { response?: { data?: { message?: string | string[] } } })
    .response?.data?.message;
  return Array.isArray(message) ? message.join(' ') : message || fallback;
}

onMounted(() => {
  void Promise.all([load(), loadOptions()]);
});
onBeforeUnmount(() => {
  sequence += 1;
});
</script>

<template>
  <div class="space-y-5 px-4 py-6 sm:px-6 lg:px-8">
    <header>
      <h1 class="text-3xl font-black text-seulanga-navy dark:text-white">Grup Pengguna</h1>
      <p class="mt-1 text-sm text-gray-500">Kelola hak akses fitur untuk akun operasional platform.</p>
    </header>
    <p v-if="error" role="alert" class="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
      {{ error }} <button type="button" class="font-bold underline" @click="load">Coba lagi</button>
    </p>
    <BaseTable
      :columns="columns"
      :data="groups"
      :loading="loading"
      row-key="id"
      :pagination="pagination"
      add-label="Tambah Grup"
      search-placeholder="Cari grup atau deskripsi..."
      @add="openCreate"
      @search="applySearch"
      @page-change="goPage"
      @edit="openEdit"
      @delete="remove"
    >
      <template #cell-name="{ row }"><span class="font-bold">{{ row.name }}</span></template>
      <template #cell-description="{ row }">{{ row.description || '—' }}</template>
      <template #cell-activeUserCount="{ row }">{{ row.activeUserCount }} akun</template>
      <template #cell-allowedTabCount="{ row }">{{ row.allowedTabCount }} tab</template>
      <template #empty>
        <p class="empty-state-title">Belum ada grup pengguna.</p>
        <p class="empty-state-desc">Tambahkan grup sebelum membuat akun GROUP_USER.</p>
      </template>
    </BaseTable>
    <GrupPenggunaFormModal
      :show="showModal"
      :group="selected"
      :access-options="accessOptions"
      :loading="saving"
      :server-error="modalError"
      @close="showModal = false"
      @submit="submit"
    />
    <Confirmation :show-confirm-dialog="showConfirmDialog" :confirm-title="confirmTitle" :confirm-message="confirmMessage">
      <button type="button" class="secondary-action" @click="cancel">Batal</button>
      <button type="button" class="danger-action" @click="confirm">Hapus</button>
    </Confirmation>
  </div>
</template>

<style scoped>
.secondary-action { @apply min-h-10 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-bold; }
.danger-action { @apply min-h-10 rounded-lg bg-rose-600 px-4 py-2 text-sm font-bold text-white; }
</style>
