<script setup lang="ts">
import InputText from '@/components/Form/InputText.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/Form.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import { pendaftarPpdbService } from '@/service/sekolah/pendaftar_ppdb';
import { ref, watch } from 'vue';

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

const defaultForm = () => ({
  name: '',
  nem: '',
});

const form = ref(defaultForm());
const isLoadingData = ref(false);

const resetForm = () => {
  form.value = defaultForm();
  errors.value = {};
};

// Watch untuk mereset form setiap kali modal dibuka / initialData berubah
watch(
  () => props.show,
  async (isShow) => {
    if (isShow) {
      if (props.mode === 'edit' && props.initialData) {
        isLoadingData.value = true;
        try {
          const response = await pendaftarPpdbService.getById(props.initialData.id.toString());
          const data = response.data;

          form.value = {
            name: data.name ?? '',
            nem: data.nem ?? '',
          };
        } catch (error) {
          // Fallback ke initialData
          form.value = {
            name: props.initialData.name || '',
            nem: props.initialData.nem || '',
          };
        } finally {
          isLoadingData.value = false;
        }
      } else {
        // Mode Add - reset form
        resetForm();
      }
    }
  },
);

const validateForm = () => {
  let isValid = true;
  errors.value = {};

  if (form.value.name.trim() === '') {
    errors.value.name = 'Nama pendaftar ppdb tidak boleh kosong.';
    isValid = false;
  }

  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  const payload = {
    name: form.value.name,
  };

  try {
    if (props.mode === 'add') {
      await pendaftarPpdbService.create(payload);
      displayNotification('Pendaftar PPDB baru berhasil ditambahkan', 'success');
    } else {
      await pendaftarPpdbService.update(props.initialData.id.toString(), payload);
      displayNotification('Data pendaftar PPDB berhasil diperbarui', 'success');
    }
  } catch (error) {
    console.error('Submit error:', error);
    displayNotification('Gagal menyimpan data mata pelajaran', 'error');
  } finally {
    emit('close');
    resetForm();
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Pendaftar PPDB Baru' : 'Edit Pendaftar PPDB'"
    :size="`max-w-md`"
    :loading="loading || isLoadingData"
    :submit-label="mode === 'add' ? 'Tambah Pendaftar PPDB' : 'Perbaharui Pendaftar PPDB'"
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
          id="pendaftar-ppdb-name"
          label="Nama Pendaftar PPDB"
          placeholder="Masukkan nama pendaftar ppdb"
          required
          :errorMessage="errors?.name"
        />
        <InputText
          v-model="form.nem"
          id="pendaftar-ppdb-nem"
          label="NEM"
          placeholder="Masukkan NEM pendaftar ppdb"
          :errorMessage="errors?.nem"
        />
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
