<script setup lang="ts">
import InputText from '@/components/Form/InputText.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import { daftarJurusanService } from '@/service/sekolah/daftar_jurusan';
import { ref, watch } from 'vue';

type Jurusan = {
  id: number;
  name: string;
};

const props = defineProps<{
  show: boolean;
  mode: 'add' | 'edit';
  initialData: Jurusan | null;
  loading: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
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
      const response = await daftarJurusanService.getById(props.initialData.id);
      const data = response.data;
      form.value = {
        name: data.name || '',
      };
    } catch (error) {
      console.error('Gagal mengambil detail jurusan:', error);
      form.value = {
        name: props.initialData.name || '',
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
    errors.value.name = 'Nama jurusan tidak boleh kosong.';
    isValid = false;
  }

  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  const payload = { ...form.value };

  try {
    if (props.mode === 'add') {
      await daftarJurusanService.create(payload);
      displayNotification('Jurusan baru berhasil ditambahkan', 'success');
    } else {
      await daftarJurusanService.update(props.initialData!.id, payload);
      displayNotification('Data jurusan berhasil diperbarui', 'success');
    }

    emit('close');
  } catch (error: any) {
    console.error('Submit error:', error);
    const errMessage = error.response?.data?.message || 'Gagal menyimpan data jurusan';

    displayNotification(Array.isArray(errMessage) ? errMessage[0] : errMessage, 'error');
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Jurusan Baru' : 'Edit Data Jurusan'"
    :loading="loading || isLoading"
    :submit-label="mode === 'add' ? 'Tambahkan Jurusan' : 'Perbarui Perubahan'"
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
        label="Nama Jurusan"
        placeholder="Masukkan nama jurusan"
        required
        :errorMessage="errors?.name"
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
