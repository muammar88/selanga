<script setup lang="ts">
import PegawaiAvatar from '@/components/Pegawai/PegawaiAvatar.vue';
import { computed, ref, watch } from 'vue';
import { useNotification } from '@/composables/useNotification';
import { strukturOrganisasiService } from '@/service/sekolah/struktur_organisasi';
import { pegawaiService } from '@/service/sekolah/pegawai';
import InputText from '@/components/Form/InputText.vue';
import SelectField from '@/components/Form/SelectField.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import Notification from '@/components/Modal/Notification.vue';

type StrukturOrganisasi = {
  id: number;
  title: string;
  pegawai_id: number | null;
  parent_id: number | null;
  sort_order: number;
};

const props = defineProps<{
  show: boolean;
  mode: 'add' | 'edit';
  initialData: StrukturOrganisasi | null;
  loading: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'success'): void;
}>();

const {
  showNotification,
  notificationType,
  notificationMessage,
  displayNotification,
  hideNotification,
} = useNotification();

const errors = ref<Record<string, string>>({});
const isLoading = ref(false);
const pegawaiOptions = ref<{ id: string; name: string; photo?: string | null }[]>([]);
const parentOptions = ref<{ id: string; name: string }[]>([]);

const defaultForm = () => ({
  title: '',
  pegawai_id: '',
  parent_id: '',
  sort_order: '0',
});

const form = ref(defaultForm());
const selectedPegawai = computed(() =>
  pegawaiOptions.value.find((pegawai) => String(pegawai.id) === String(form.value.pegawai_id)),
);

const resetForm = () => {
  form.value = defaultForm();
  errors.value = {};
};

const fetchDropdowns = async () => {
  try {
    const [pegawaiRes, strukturRes] = await Promise.all([
      pegawaiService.getOptions(),
      strukturOrganisasiService.getOptions(),
    ]);

    pegawaiOptions.value = pegawaiRes.data.map((item: any) => ({
      id: String(item.id),
      name: item.name,
      photo: item.photo,
    }));

    parentOptions.value = strukturRes.data.map((item: any) => ({
      id: String(item.id),
      name: item.title, // using title as name for dropdown
    }));
  } catch (error) {
    console.error('Gagal mengambil data dropdown:', error);
  }
};

const loadFormData = async () => {
  if (props.mode === 'edit' && props.initialData) {
    isLoading.value = true;
    await fetchDropdowns();

    try {
      const response = await strukturOrganisasiService.getById(props.initialData.id);
      const data = response.data;
      form.value = {
        title: data.title || '',
        pegawai_id: data.pegawai_id ? String(data.pegawai_id) : '',
        parent_id: data.parent_id ? String(data.parent_id) : '',
        sort_order: data.sort_order !== undefined ? String(data.sort_order) : '0',
      };
    } catch (error) {
      console.error('Gagal mengambil detail struktur organisasi:', error);
      form.value = {
        title: props.initialData.title || '',
        pegawai_id: props.initialData.pegawai_id ? String(props.initialData.pegawai_id) : '',
        parent_id: props.initialData.parent_id ? String(props.initialData.parent_id) : '',
        sort_order:
          props.initialData.sort_order !== undefined ? String(props.initialData.sort_order) : '0',
      };
    } finally {
      isLoading.value = false;
    }
  } else {
    resetForm();
    await fetchDropdowns();
  }
};

watch(
  () => props.show,
  async (isShow) => {
    if (isShow) {
      await loadFormData();
    } else {
      resetForm();
    }
  },
);

const validateForm = () => {
  let isValid = true;
  errors.value = {};

  if (!form.value.title.trim()) {
    errors.value.title = 'Judul jabatan tidak boleh kosong.';
    isValid = false;
  }

  if (form.value.sort_order === '') {
    errors.value.sort_order = 'Urutan harus diisi.';
    isValid = false;
  }
  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  const payload = {
    title: form.value.title,
    pegawai_id: form.value.pegawai_id ? Number(form.value.pegawai_id) : undefined,
    parent_id: form.value.parent_id ? Number(form.value.parent_id) : undefined,
    sort_order: form.value.sort_order ? Number(form.value.sort_order) : 0,
  };

  isLoading.value = true;
  try {
    if (props.mode === 'add') {
      await strukturOrganisasiService.create(payload);
      displayNotification('Data struktur organisasi berhasil ditambahkan', 'success');
    } else {
      await strukturOrganisasiService.update(props.initialData!.id, payload);
      displayNotification('Data struktur organisasi berhasil diperbarui', 'success');
    }

    emit('success');
    emit('close');
  } catch (error: any) {
    console.error('Submit error:', error);
    const errMessage = error.response?.data?.message || 'Gagal menyimpan data struktur organisasi';

    displayNotification(Array.isArray(errMessage) ? errMessage[0] : errMessage, 'error');
  } finally {
    isLoading.value = false;
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Jabatan Baru' : 'Edit Jabatan'"
    :loading="loading || isLoading"
    :submit-label="mode === 'add' ? 'Tambahkan Jabatan' : 'Perbarui Perubahan'"
    @close="emit('close')"
    @cancel="emit('close')"
    :size="`max-w-md`"
    @submit="handleSubmit"
  >
    <div v-if="isLoading" class="flex justify-center items-center py-20">
      <LoadingSpinner label="Mengambil data terbaru..." />
    </div>

    <div v-else class="space-y-5">
      <InputText
        v-model="form.title"
        id="title"
        label="Judul Jabatan"
        placeholder="Contoh: Kepala Sekolah"
        required
        :errorMessage="errors?.title"
      />

      <SelectField
        v-model="form.pegawai_id"
        id="pegawai_id"
        label="Pegawai (Opsional)"
        placeholder="Pilih Pegawai"
        :options="pegawaiOptions"
        :errorMessage="errors?.pegawai_id"
      />
      <div v-if="selectedPegawai" class="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2">
        <PegawaiAvatar :name="selectedPegawai.name" :photo="selectedPegawai.photo" :size="32" />
        <span class="text-xs font-medium text-gray-600">
          {{ selectedPegawai.name }}
        </span>
      </div>

      <SelectField
        v-model="form.parent_id"
        id="parent_id"
        label="Atasan / Parent (Opsional)"
        placeholder="Pilih Atasan"
        :options="parentOptions"
        :errorMessage="errors?.parent_id"
      />

      <InputText
        v-model="form.sort_order"
        id="sort_order"
        label="Urutan Tampil (Sort Order)"
        type="number"
        placeholder="Contoh: 1"
        required
        :errorMessage="errors?.sort_order"
      />
    </div>
  </BaseFormModal>

  <!-- Notification Modal -->
  <Notification
    :show-notification="showNotification"
    :notification-type="notificationType"
    :notification-message-html="notificationMessage"
    @close="hideNotification"
  />
</template>
