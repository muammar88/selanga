<script setup lang="ts">
import { ref, watch } from 'vue';
import { useNotification } from '@/composables/useNotification';
import { ekstrakulikulerService } from '@/service/sekolah/ekstrakulikuler';
import InputText from '@/components/Form/InputText.vue';
import Textarea from '@/components/Form/Textarea.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import Notification from '@/components/Modal/Notification.vue';

type Ekstrakulikuler = {
  id: number;
  name: string;
  description: string | null;
  schedule: string | null;
  coach: string | null;
  image: string | null;
};

const props = defineProps<{
  show: boolean;
  mode: 'add' | 'edit';
  initialData: Ekstrakulikuler | null;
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

const defaultForm = () => ({
  name: '',
  description: '',
  schedule: '',
  coach: '',
});

const form = ref(defaultForm());

const resetForm = () => {
  form.value = defaultForm();
  errors.value = {};
};

const loadFormData = async () => {
  if (props.mode === 'edit' && props.initialData) {
    isLoading.value = true;
    try {
      const response = await ekstrakulikulerService.getById(props.initialData.id);
      const data = response.data;
      form.value = {
        name: data.name || '',
        description: data.description || '',
        schedule: data.schedule || '',
        coach: data.coach || '',
      };
    } catch (error) {
      console.error('Gagal mengambil detail ekstrakurikuler:', error);
      form.value = {
        name: props.initialData.name || '',
        description: props.initialData.description || '',
        schedule: props.initialData.schedule || '',
        coach: props.initialData.coach || '',
      };
    } finally {
      isLoading.value = false;
    }
  } else {
    resetForm();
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

  if (!form.value.name.trim()) {
    errors.value.name = 'Nama ekstrakurikuler tidak boleh kosong.';
    isValid = false;
  }
  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  const payload = { ...form.value };

  isLoading.value = true;
  try {
    if (props.mode === 'add') {
      await ekstrakulikulerService.create(payload);
      displayNotification('Ekstrakurikuler baru berhasil ditambahkan', 'success');
    } else {
      await ekstrakulikulerService.update(props.initialData!.id, payload);
      displayNotification('Data ekstrakurikuler berhasil diperbarui', 'success');
    }

    emit('success');
    emit('close');
  } catch (error: any) {
    console.error('Submit error:', error);
    const errMessage = error.response?.data?.message || 'Gagal menyimpan data ekstrakurikuler';

    displayNotification(Array.isArray(errMessage) ? errMessage[0] : errMessage, 'error');
  } finally {
    isLoading.value = false;
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Ekstrakurikuler Baru' : 'Edit Data Ekstrakurikuler'"
    :loading="loading || isLoading"
    :submit-label="mode === 'add' ? 'Tambahkan Ekstrakurikuler' : 'Perbarui Perubahan'"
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
        v-model="form.name"
        id="name"
        label="Nama Ekstrakurikuler"
        placeholder="Contoh: Pramuka"
        required
        :errorMessage="errors?.name"
      />
      
      <!-- Fallback text area if the Textarea component isn't available, but we assume it's like InputText -->
      <div class="space-y-2">
        <label for="description" class="block text-sm font-medium text-gray-700">Deskripsi</label>
        <textarea
          id="description"
          v-model="form.description"
          rows="3"
          placeholder="Tulis deskripsi singkat..."
          class="block w-full rounded-md border-gray-300 shadow-sm focus:border-[#455494] focus:ring-[#455494] sm:text-sm border py-2 px-3 outline-none"
        ></textarea>
      </div>

      <InputText
        v-model="form.schedule"
        id="schedule"
        label="Jadwal"
        placeholder="Contoh: Setiap Jumat, 15:00"
      />
      <InputText
        v-model="form.coach"
        id="coach"
        label="Pembina / Pelatih"
        placeholder="Contoh: Bpk. Budi Santoso"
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
