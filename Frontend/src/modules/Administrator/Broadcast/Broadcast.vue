<script setup lang="ts">
import BaseModal from '@/components/Modal/Form.vue';
import BaseTable, { type TableColumn } from '@/components/Table/BaseTable.vue';
import {
  broadcastsService,
  type Broadcast,
  type BroadcastSchool,
} from '@/service/administrator/broadcasts';
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';

const columns: TableColumn[] = [
  { key: 'sentAt', label: 'Waktu kirim' },
  { key: 'title', label: 'Judul' },
  { key: 'source', label: 'Sumber' },
  { key: 'senderName', label: 'Pengirim' },
  { key: 'audienceMode', label: 'Cakupan' },
  { key: 'recipientCount', label: 'Penerima' },
  { key: 'readCount', label: 'Sudah dibaca' },
  { key: 'detail', label: 'Detail' },
];
const rows = ref<Broadcast[]>([]);
const total = ref(0);
const page = ref(1);
const limit = 10;
const search = ref('');
const source = ref('');
const loading = ref(true);
const error = ref('');
const showForm = ref(false);
const formError = ref('');
const saving = ref(false);
const schools = ref<BroadcastSchool[]>([]);
const selectedSchoolMap = ref<Record<string, BroadcastSchool>>({});
const schoolSearch = ref('');
const schoolPage = ref(1);
const schoolTotal = ref(0);
const schoolLimit = 10;
const schoolLoading = ref(false);
const schoolError = ref('');
const form = ref({
  title: '',
  body: '',
  mode: 'SELECTED' as 'SELECTED' | 'ALL_AT_SEND',
  requestKey: '',
});
const detail = ref<Broadcast | null>(null);
const showDetail = ref(false);
const recipients = ref<Array<{
  id: string;
  schoolName: string | null;
  schoolUuid: string;
  readAt: string | null;
}>>([]);
const recipientPage = ref(1);
const recipientTotal = ref(0);
let sequence = 0;
let schoolSequence = 0;

const pagination = computed(() => ({
  currentPage: page.value,
  totalPages: Math.max(1, Math.ceil(total.value / limit)),
  totalRow: total.value,
  perPage: limit,
}));
const recipientPages = computed(() =>
  Math.max(1, Math.ceil(recipientTotal.value / 10)),
);
const schoolPages = computed(() =>
  Math.max(1, Math.ceil(schoolTotal.value / schoolLimit)),
);
const selectedSchools = computed(() =>
  Object.values(selectedSchoolMap.value),
);

const load = async () => {
  const current = ++sequence;
  loading.value = true;
  error.value = '';
  try {
    const result = await broadcastsService.list({
      search: search.value || undefined,
      source: source.value || undefined,
      page: page.value,
      limit,
    });
    if (current !== sequence) return;
    rows.value = result.list;
    total.value = result.total;
  } catch (loadError) {
    if (current !== sequence) return;
    rows.value = [];
    total.value = 0;
    error.value = messageOf(loadError, 'Broadcast gagal dimuat.');
  } finally {
    if (current === sequence) loading.value = false;
  }
};
const openForm = async () => {
  formError.value = '';
  form.value = {
    title: '',
    body: '',
    mode: 'SELECTED',
    requestKey: newRequestKey(),
  };
  selectedSchoolMap.value = {};
  schoolSearch.value = '';
  schoolPage.value = 1;
  schoolTotal.value = 0;
  schoolError.value = '';
  showForm.value = true;
  try {
    await loadSchoolOptions();
  } catch (loadError) {
    error.value = messageOf(loadError, 'Pilihan sekolah gagal dimuat.');
  }
};
const loadSchoolOptions = async () => {
  const current = ++schoolSequence;
  schoolLoading.value = true;
  schoolError.value = '';
  try {
    const result = await broadcastsService.schools({
      search: schoolSearch.value.trim() || undefined,
      page: schoolPage.value,
      limit: schoolLimit,
    });
    if (current !== schoolSequence) return;
    schools.value = result.list;
    schoolTotal.value = result.total;
  } catch (loadError) {
    if (current !== schoolSequence) return;
    schools.value = [];
    schoolTotal.value = 0;
    schoolError.value = messageOf(
      loadError,
      'Pilihan sekolah gagal dimuat.',
    );
  } finally {
    if (current === schoolSequence) schoolLoading.value = false;
  }
};
const applySchoolSearch = () => {
  schoolPage.value = 1;
  void loadSchoolOptions();
};
const goSchoolPage = (next: number) => {
  if (
    !Number.isInteger(next) ||
    next < 1 ||
    next > schoolPages.value ||
    next === schoolPage.value
  ) {
    return;
  }
  schoolPage.value = next;
  void loadSchoolOptions();
};
const toggleSchool = (school: BroadcastSchool, checked: boolean) => {
  if (checked) selectedSchoolMap.value[school.uuid] = school;
  else delete selectedSchoolMap.value[school.uuid];
};
const removeSelectedSchool = (uuid: string) => {
  delete selectedSchoolMap.value[uuid];
};
const submit = async () => {
  if (saving.value) return;
  formError.value = '';
  if (!form.value.title.trim() || !form.value.body.trim()) {
    formError.value = 'Judul dan isi pesan wajib diisi.';
    return;
  }
  if (form.value.mode === 'SELECTED' && selectedSchools.value.length === 0) {
    formError.value = 'Pilih minimal satu sekolah penerima.';
    return;
  }
  saving.value = true;
  try {
    await broadcastsService.create({
      title: form.value.title.trim(),
      body: form.value.body.trim(),
      mode: form.value.mode,
      schoolUuids:
        form.value.mode === 'SELECTED'
          ? selectedSchools.value.map((school) => school.uuid)
          : undefined,
      requestKey: form.value.requestKey,
    });
    showForm.value = false;
    await load();
  } catch (saveError) {
    formError.value = messageOf(saveError, 'Broadcast gagal dikirim.');
  } finally {
    saving.value = false;
  }
};
const openDetail = async (row: Broadcast) => {
  detail.value = row;
  showDetail.value = true;
  recipientPage.value = 1;
  await Promise.all([loadDetail(row.id), loadRecipients(row.id)]);
};
const loadDetail = async (id: string) => {
  try {
    detail.value = await broadcastsService.detail(id);
  } catch (loadError) {
    error.value = messageOf(loadError, 'Detail broadcast gagal dimuat.');
  }
};
const loadRecipients = async (id: string) => {
  try {
    const result = await broadcastsService.recipients(id, recipientPage.value);
    recipients.value = result.list;
    recipientTotal.value = result.total;
  } catch (loadError) {
    error.value = messageOf(loadError, 'Penerima broadcast gagal dimuat.');
  }
};
const changeRecipientPage = async (next: number) => {
  if (!detail.value || next < 1 || next > recipientPages.value) return;
  recipientPage.value = next;
  await loadRecipients(detail.value.id);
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
const dateTime = (value: string) =>
  new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
const newRequestKey = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? `broadcast-${crypto.randomUUID()}`
    : `broadcast-${Date.now()}-${Math.random().toString(36).slice(2)}`;
function messageOf(errorValue: unknown, fallback: string) {
  const message = (errorValue as { response?: { data?: { message?: string | string[] } } })
    .response?.data?.message;
  return Array.isArray(message) ? message.join(' ') : message || fallback;
}
onMounted(load);
onBeforeUnmount(() => {
  sequence += 1;
  schoolSequence += 1;
});
</script>

<template>
  <div class="space-y-5 px-4 py-6 sm:px-6 lg:px-8">
    <header class="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 class="text-3xl font-black text-seulanga-navy dark:text-white">Broadcast</h1>
        <p class="mt-1 text-sm text-gray-500">Pesan manual untuk administrator sekolah.</p>
      </div>
      <button type="button" class="primary-action" @click="openForm">Tulis Pesan</button>
    </header>
    <p v-if="error" role="alert" class="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
      {{ error }} <button type="button" class="font-bold underline" @click="load">Coba lagi</button>
    </p>
    <form class="flex flex-wrap items-end gap-2 rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900" @submit.prevent="applyFilters">
      <label class="field min-w-[240px] flex-1">Pencarian<input v-model="search" placeholder="Judul, isi, atau pengirim" /></label>
      <label class="field">Sumber<select v-model="source"><option value="">Semua</option><option value="MANUAL">Manual</option><option value="SYSTEM">Sistem</option></select></label>
      <button type="submit" class="primary-action">Terapkan</button>
    </form>
    <BaseTable
      :columns="columns"
      :data="rows"
      :loading="loading"
      row-key="id"
      :pagination="pagination"
      :show-add="false"
      :show-search="false"
      :show-numbering="false"
      :show-actions="false"
      @page-change="goPage"
    >
      <template #cell-sentAt="{ row }">{{ dateTime(row.sentAt) }}</template>
      <template #cell-title="{ row }"><strong>{{ row.title }}</strong></template>
      <template #cell-source="{ row }">{{ row.source === 'MANUAL' ? 'Manual' : 'Sistem' }}</template>
      <template #cell-senderName="{ row }">{{ row.senderName || 'Sistem' }}</template>
      <template #cell-audienceMode="{ row }">{{ row.audienceMode === 'SELECTED' ? 'Sekolah dipilih' : 'Semua saat kirim' }}</template>
      <template #cell-recipientCount="{ row }">{{ row.recipientCount }}</template>
      <template #cell-readCount="{ row }">{{ row.readCount || 0 }}</template>
      <template #cell-detail="{ row }"><button type="button" class="font-bold text-seulanga-blue underline" @click="openDetail(row)">Lihat</button></template>
      <template #empty><p class="empty-state-title">Belum ada Broadcast.</p><p class="empty-state-desc">Kirim pesan pertama kepada administrator sekolah.</p></template>
    </BaseTable>

    <BaseModal
      :show="showForm"
      title="Tulis Broadcast"
      :loading="saving"
      submit-label="Kirim Pesan"
      @close="showForm = false"
      @cancel="showForm = false"
      @submit="submit"
    >
      <p v-if="formError" role="alert" class="mb-4 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{{ formError }}</p>
      <div class="space-y-4">
        <label class="field">Judul<input v-model="form.title" maxlength="160" required /></label>
        <label class="field">Isi pesan<textarea v-model="form.body" rows="6" maxlength="10000" required /></label>
        <label class="field">Target
          <select v-model="form.mode">
            <option value="SELECTED">Sekolah tertentu</option>
            <option value="ALL_AT_SEND">Semua sekolah saat kirim</option>
          </select>
        </label>
        <section v-if="form.mode === 'SELECTED'" class="space-y-3 rounded-xl border border-gray-200 p-3">
          <div class="flex flex-wrap gap-2">
            <input
              v-model="schoolSearch"
              maxlength="140"
              placeholder="Cari nama sekolah atau kabupaten/kota"
              class="min-h-10 min-w-[220px] flex-1 rounded-lg border border-gray-300 px-2 text-sm"
              @keyup.enter.prevent="applySchoolSearch"
            />
            <button type="button" class="secondary-action" @click="applySchoolSearch">
              Cari Sekolah
            </button>
          </div>
          <p v-if="schoolError" role="alert" class="rounded-lg bg-rose-50 p-2 text-xs text-rose-700">
            {{ schoolError }}
            <button type="button" class="font-bold underline" @click="loadSchoolOptions">Coba lagi</button>
          </p>
          <p v-else-if="schoolLoading" class="text-sm text-gray-500">Memuat pilihan sekolah...</p>
          <div v-else class="max-h-64 space-y-2 overflow-y-auto">
            <p v-if="schools.length === 0" class="text-sm text-gray-500">
              Tidak ada sekolah yang cocok.
            </p>
            <label v-for="school in schools" :key="school.uuid" class="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                :checked="Boolean(selectedSchoolMap[school.uuid])"
                @change="toggleSchool(school, ($event.target as HTMLInputElement).checked)"
              />
              {{ school.name || 'Sekolah tanpa nama' }}
              <span class="text-xs text-gray-500">{{ school.region }}</span>
            </label>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-2">
            <span class="text-xs text-gray-500">{{ schoolTotal }} sekolah eligible</span>
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="secondary-action"
                :disabled="schoolPage <= 1 || schoolLoading"
                @click="goSchoolPage(schoolPage - 1)"
              >
                Sebelumnya
              </button>
              <span class="text-xs font-bold">Halaman {{ schoolPage }} / {{ schoolPages }}</span>
              <button
                type="button"
                class="secondary-action"
                :disabled="schoolPage >= schoolPages || schoolLoading"
                @click="goSchoolPage(schoolPage + 1)"
              >
                Berikutnya
              </button>
            </div>
          </div>
          <div v-if="selectedSchools.length > 0" class="space-y-2 border-t border-gray-100 pt-2">
            <p class="text-xs font-bold uppercase text-gray-500">Sekolah dipilih</p>
            <div class="flex flex-wrap gap-2">
              <button
                v-for="school in selectedSchools"
                :key="school.uuid"
                type="button"
                class="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-bold text-blue-800"
                :aria-label="`Hapus ${school.name || school.uuid} dari target`"
                @click="removeSelectedSchool(school.uuid)"
              >
                {{ school.name || school.uuid }} ×
              </button>
            </div>
          </div>
        </section>
        <p v-else class="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
          Pesan dikirim ke snapshot semua sekolah eligible saat tombol Kirim ditekan. Sekolah yang didaftarkan setelahnya tidak menerima histori ini.
        </p>
        <p class="text-xs text-gray-500">
          Target: {{ form.mode === 'ALL_AT_SEND' ? 'semua sekolah saat kirim' : `${selectedSchools.length} sekolah dipilih` }}
        </p>
      </div>
    </BaseModal>

    <BaseModal
      :show="showDetail"
      title="Detail Broadcast"
      :hide-footer="true"
      @close="showDetail = false"
      @cancel="showDetail = false"
      @submit="showDetail = false"
    >
      <template v-if="detail">
        <h2 class="text-xl font-black">{{ detail.title }}</h2>
        <p class="mt-1 text-xs text-gray-500">{{ dateTime(detail.sentAt) }} · {{ detail.senderName || 'Sistem' }}</p>
        <p class="mt-4 whitespace-pre-wrap break-words rounded-xl bg-gray-50 p-4 text-sm">{{ detail.body }}</p>
        <h3 class="mt-5 font-black">Penerima ({{ recipientTotal }})</h3>
        <ul class="mt-2 divide-y divide-gray-100 rounded-xl border border-gray-200">
          <li v-for="recipient in recipients" :key="recipient.id" class="flex items-center justify-between gap-3 p-3 text-sm">
            <span>{{ recipient.schoolName || recipient.schoolUuid }}</span>
            <span class="text-xs text-gray-500">{{ recipient.readAt ? dateTime(recipient.readAt) : 'Belum dibaca' }}</span>
          </li>
        </ul>
        <div class="mt-3 flex items-center justify-end gap-2">
          <button type="button" class="secondary-action" :disabled="recipientPage <= 1" @click="changeRecipientPage(recipientPage - 1)">Sebelumnya</button>
          <span class="text-xs">{{ recipientPage }} / {{ recipientPages }}</span>
          <button type="button" class="secondary-action" :disabled="recipientPage >= recipientPages" @click="changeRecipientPage(recipientPage + 1)">Berikutnya</button>
        </div>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.primary-action { @apply min-h-10 rounded-xl bg-seulanga-navy px-4 py-2 text-sm font-bold text-white disabled:opacity-50; }
.secondary-action { @apply min-h-9 rounded-lg border border-gray-300 bg-white px-3 py-1 text-xs font-bold disabled:opacity-40; }
.field { @apply grid gap-1 text-[11px] font-bold text-gray-600 dark:text-gray-300; }
.field input, .field select, .field textarea { @apply min-h-10 rounded-lg border border-gray-300 bg-white px-2 text-sm font-normal text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white; }
</style>
