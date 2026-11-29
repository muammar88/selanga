<script setup lang="ts">
import BaseTable, { type TableColumn } from '@/components/Table/BaseTable.vue';
import Confirmation from '@/components/Modal/Confirmation.vue';
import { useConfirmation } from '@/composables/useConfirmation';
import { userGroupsService, type UserGroup } from '@/service/administrator/userGroups';
import { usersService, type PlatformUser } from '@/service/administrator/users';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import PenggunaFormModal from './components/PenggunaFormModal.vue';

const columns: TableColumn[] = [
  { key: 'fullname', label: 'Nama lengkap' },
  { key: 'username', label: 'Username' },
  { key: 'systemRole', label: 'Jenis akun' },
  { key: 'group', label: 'Grup' },
  { key: 'status', label: 'Status' },
];
const users = ref<PlatformUser[]>([]);
const groups = ref<UserGroup[]>([]);
const total = ref(0);
const page = ref(1);
const limit = 10;
const search = ref('');
const loading = ref(true);
const error = ref('');
const modalError = ref('');
const showModal = ref(false);
const selected = ref<PlatformUser | null>(null);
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
    const result = await usersService.list({
      search: search.value || undefined,
      page: page.value,
      limit,
    });
    if (current !== sequence) return;
    users.value = result.list;
    total.value = result.total;
  } catch (loadError) {
    if (current !== sequence) return;
    users.value = [];
    total.value = 0;
    error.value = messageOf(loadError, 'Pengguna gagal dimuat.');
  } finally {
    if (current === sequence) loading.value = false;
  }
};
const loadGroups = async () => {
  try {
    groups.value = (
      await userGroupsService.list({ page: 1, limit: 100 })
    ).list;
  } catch (loadError) {
    modalError.value = messageOf(loadError, 'Daftar grup gagal dimuat.');
  }
};
const openCreate = () => {
  modalError.value = '';
  selected.value = null;
  if (groups.value.length === 0) {
    modalError.value = 'Buat grup pengguna terlebih dahulu sebelum menambah akun.';
    return;
  }
  showModal.value = true;
};
const openEdit = (user: PlatformUser) => {
  modalError.value = '';
  selected.value = user;
  if (!user.groupId) {
    modalError.value = 'Akun ini tidak memiliki grup yang dapat diubah.';
    return;
  }
  showModal.value = true;
};
const submit = async (payload: {
  fullname: string;
  username: string;
  groupId: number;
  password?: string;
}) => {
  if (saving.value) return;
  saving.value = true;
  modalError.value = '';
  try {
    if (selected.value) {
      await usersService.update(selected.value.id, payload);
    } else {
      await usersService.create(payload);
    }
    showModal.value = false;
    await load();
  } catch (saveError) {
    modalError.value = messageOf(saveError, 'Pengguna gagal disimpan.');
  } finally {
    saving.value = false;
  }
};
const deactivate = (user: PlatformUser) => {
  if (user.systemRole !== 'GROUP_USER') return;
  displayConfirmation(
    'Nonaktifkan pengguna?',
    `Akun <strong>${escapeHtml(user.username)}</strong> akan dinonaktifkan dan sesi lamanya dicabut. Riwayat transaksi dan audit tetap dipertahankan.`,
    async () => {
      try {
        await usersService.remove(user.id);
        if (users.value.length === 1 && page.value > 1) page.value -= 1;
        await load();
      } catch (removeError) {
        error.value = messageOf(removeError, 'Pengguna gagal dinonaktifkan.');
      }
    },
    'Nonaktifkan',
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
  void Promise.all([load(), loadGroups()]);
});
onBeforeUnmount(() => {
  sequence += 1;
});
</script>

<template>
  <div class="space-y-5 px-4 py-6 sm:px-6 lg:px-8">
    <header>
      <h1 class="text-3xl font-black text-seulanga-navy dark:text-white">Pengguna</h1>
      <p class="mt-1 text-sm text-gray-500">Akun GROUP_USER mengikuti tepat satu grup akses.</p>
    </header>
    <p v-if="error || modalError" role="alert" class="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
      {{ error || modalError }}
      <button v-if="error" type="button" class="font-bold underline" @click="load">Coba lagi</button>
    </p>
    <BaseTable
      :columns="columns"
      :data="users"
      :loading="loading"
      row-key="id"
      :pagination="pagination"
      add-label="Tambah Pengguna"
      search-placeholder="Cari nama, username, atau grup..."
      @add="openCreate"
      @search="applySearch"
      @page-change="goPage"
      @edit="openEdit"
      @delete="deactivate"
    >
      <template #cell-fullname="{ row }"><span class="font-bold">{{ row.fullname }}</span></template>
      <template #cell-username="{ row }"><span class="font-mono text-xs">{{ row.username }}</span></template>
      <template #cell-systemRole="{ row }">
        <span class="rounded-full bg-gray-100 px-2 py-1 text-xs font-bold">
          {{ row.systemRole === 'ADMINISTRATOR' ? 'Administrator' : 'Pengguna grup' }}
        </span>
      </template>
      <template #cell-group="{ row }">{{ row.group?.name || '—' }}</template>
      <template #cell-status="{ row }">
        <span class="rounded-full px-2 py-1 text-xs font-bold" :class="row.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'">
          {{ row.isActive ? 'Aktif' : 'Nonaktif' }}
        </span>
      </template>
      <template #row-actions="{ row }">
        <template v-if="row.systemRole === 'GROUP_USER'">
          <button type="button" class="font-bold text-amber-700" @click="openEdit(row)">Edit</button>
          <button type="button" class="font-bold text-rose-700" @click="deactivate(row)">Nonaktifkan</button>
        </template>
        <span v-else class="text-xs text-gray-400">Kelola lewat profil sendiri</span>
      </template>
      <template #empty>
        <p class="empty-state-title">Belum ada pengguna.</p>
        <p class="empty-state-desc">Buat grup terlebih dahulu, lalu tambahkan akun GROUP_USER.</p>
      </template>
    </BaseTable>
    <PenggunaFormModal
      :show="showModal"
      :user="selected"
      :groups="groups"
      :loading="saving"
      :server-error="modalError"
      @close="showModal = false"
      @submit="submit"
    />
    <Confirmation :show-confirm-dialog="showConfirmDialog" :confirm-title="confirmTitle" :confirm-message="confirmMessage">
      <button type="button" class="secondary-action" @click="cancel">Batal</button>
      <button type="button" class="danger-action" @click="confirm">Nonaktifkan</button>
    </Confirmation>
  </div>
</template>

<style scoped>
.secondary-action { @apply min-h-10 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-bold; }
.danger-action { @apply min-h-10 rounded-lg bg-rose-600 px-4 py-2 text-sm font-bold text-white; }
</style>
