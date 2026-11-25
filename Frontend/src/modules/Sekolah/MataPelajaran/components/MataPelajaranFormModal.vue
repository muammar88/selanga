<script setup lang="ts">
import InputText from '@/components/Form/InputText.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import { mataPelajaranService } from '@/service/sekolah/mata_pelajaran';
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
          const response = await mataPelajaranService.getById(props.initialData.id.toString());
          const data = response.data;

          form.value = {
            name: data.name ?? '',
          };
        } catch (error) {
          // Fallback ke initialData
          form.value = {
            name: props.initialData.name || '',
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
    errors.value.name = 'Nama mata pelajaran tidak boleh kosong.';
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
      await mataPelajaranService.create(payload);
      displayNotification('Mata pelajaran baru berhasil ditambahkan', 'success');
    } else {
      await mataPelajaranService.update(props.initialData.id.toString(), payload);
      displayNotification('Data mata pelajaran berhasil diperbarui', 'success');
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
    :title="mode === 'add' ? 'Tambah Mata Pelajaran Baru' : 'Edit Mata Pelajaran'"
    :size="`max-w-md`"
    :loading="loading || isLoadingData"
    :submit-label="mode === 'add' ? 'Tambah Mata Pelajaran' : 'Perbaharui Mata Pelajaran'"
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
          id="mata-pelajaran-name"
          label="Nama Mata Pelajaran"
          placeholder="Masukkan nama mata pelajaran"
          required
          :errorMessage="errors?.name"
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
