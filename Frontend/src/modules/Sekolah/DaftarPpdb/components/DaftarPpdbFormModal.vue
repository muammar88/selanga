<script setup lang="ts">
import InputText from '@/components/Form/InputText.vue';
import TextArea from '@/components/Form/TextArea.vue';
import SelectFieldCustom from '@/components/Form/SelectFieldCustom.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/Form.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import { tahunAjaranService } from '@/service/sekolah/tahun_ajaran';

import { ref, watch } from 'vue';
import { ppdbService } from '@/service/sekolah/ppdb';

const {
  showNotification,
  notificationType,
  notificationMessage,
  displayNotification,
  hideNotification,
} = useNotification();

const props = defineProps<{
  show: boolean;
  mode: 'add' | 'edit';
  initialData: any | null;
  loading: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const uuid = localStorage.getItem('uuid') || '';
const errors = ref<Record<string, string>>({});
const tahunAjaranOptions = ref([{ id: 0, name: '-- Pilih Tahun Ajaran --' }]);

const defaultForm = () => ({
  name: '',
  description: '',
  tahun_ajaran_id: 0,
  start_date: '',
  end_date: '',
});

const form = ref(defaultForm());
const isLoadingData = ref(false);
const isLoadingOptions = ref(false);

const resetForm = () => {
  form.value = defaultForm();
  errors.value = {};
};

watch(
  () => props.show,
  async (isShow) => {
    if (isShow) {
      await fetchOptions();
      if (props.mode === 'edit' && props.initialData) {
        isLoadingData.value = true;
        try {
          const response = await ppdbService.getById(props.initialData.id.toString());
          const data = response.data;

          form.value = {
            name: data.name ?? '',
            description: data.description ?? '',
            tahun_ajaran_id: data.tahun_ajaran_id ?? 0,
            start_date: data.start_date ? data.start_date.split('T')[0] : '',
            end_date: data.end_date ? data.end_date.split('T')[0] : '',
          };
        } catch {
          resetForm();
        } finally {
          isLoadingData.value = false;
        }
      } else {
        resetForm();
      }
    }
  },
);

const validateForm = () => {
  let isValid = true;
  errors.value = {};

  if (form.value.name.trim() === '') {
    errors.value.name = 'Nama ppdb tidak boleh kosong.';
    isValid = false;
  }

  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  const payload = {
    name: form.value.name,
    description: form.value.description,
    tahun_ajaran_id: form.value.tahun_ajaran_id,
    start_date: form.value.start_date,
    end_date: form.value.end_date,
  };

  try {
    if (props.mode === 'add') {
      await ppdbService.create(payload);
      displayNotification('PPDB baru berhasil ditambahkan', 'success');
    } else {
      await ppdbService.update(props.initialData.id.toString(), payload);
      displayNotification('Data PPDB berhasil diperbarui', 'success');
    }
  } catch (error) {
    console.error('Submit error:', error);
    displayNotification('Gagal menyimpan data ppdb', 'error');
  } finally {
    emit('close');
    resetForm();
  }
};

const fetchOptions = async () => {
  isLoadingOptions.value = true;
  try {
    const res = await tahunAjaranService.getAllOption();
    tahunAjaranOptions.value = [];
    tahunAjaranOptions.value.push({ id: 0, name: '--- Pilih Tahun Ajaran ---' }, ...res.data.list);
  } catch (error) {
    console.error('Failed to fetch options:', error);
  } finally {
    isLoadingOptions.value = false;
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah PPDB Baru' : 'Edit PPDB'"
    :size="`max-w-md`"
    :loading="loading || isLoadingData"
    :submit-label="mode === 'add' ? 'Tambah PPDB Baru' : 'Perbaharui PPDB'"
    @close="
      emit('close');
      resetForm();
    "
    @cancel="
      emit('close');
      resetForm();
    "
    @submit="handleSubmit"
  >
    <div v-if="isLoadingData" class="flex justify-center items-center py-20">
      <LoadingSpinner label="Mengambil data terbaru..." />
    </div>
    <div v-else class="space-y-5">
      <div class="grid grid-cols-1 gap-5">
        <InputText
          v-model="form.name"
          id="ppdb-name"
          label="Nama PPDB"
          placeholder="Masukkan nama ppdb"
          required
          :errorMessage="errors?.name"
        />
        <SelectFieldCustom
          v-model="form.tahun_ajaran_id"
          id="schedule-day"
          label="Tahun Ajaran"
          :options="tahunAjaranOptions"
          placeholder="Pilih Tahun Ajaran"
          required
          :error="errors?.tahun_ajaran"
        />
        <TextArea
          v-model="form.description"
          id="ppdb-description"
          label="Deskripsi PPDB"
          placeholder="Masukkan deskripsi ppdb"
          required
          :errorMessage="errors?.description"
        />
        <div class="grid grid-cols-2 gap-5">
          <InputText
            v-model="form.start_date"
            id="schedule-start-date"
            label="Tanggal Mulai"
            type="date"
            required
            :errorMessage="errors?.start_date"
          />
          <InputText
            v-model="form.end_date"
            id="schedule-end-date"
            label="Tanggal Selesai"
            type="date"
            required
            :errorMessage="errors?.end_date"
          />
        </div>
      </div>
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
