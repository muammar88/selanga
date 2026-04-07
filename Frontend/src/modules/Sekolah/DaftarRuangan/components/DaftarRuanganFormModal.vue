<script setup lang="ts">
import { ref, watch } from 'vue';
import { useNotification } from '@/composables/useNotification';
import { daftarRuanganService } from '@/service/admin_sekolah/daftar_ruangan';
import InputText from '@/components/Form/InputText.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/Form.vue';
import Notification from '@/components/Modal/Notification.vue';

const props = defineProps<{
  show: boolean;
  mode: 'add' | 'edit';
  initialData: any | null;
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
      const response = await daftarRuanganService.getById(props.initialData.id);
      const data = response.data;
      form.value = {
        name: data.name || '',
      };
    } catch (error) {
      console.error('Gagal mengambil detail ruangan:', error);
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
    }
  },
);

const validateForm = () => {
  let isValid = true;
  errors.value = {};

  if (!form.value.name.trim()) {
    errors.value.name = 'Nama ruangan tidak boleh kosong.';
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
      await daftarRuanganService.create(payload);
      displayNotification('Ruangan baru berhasil ditambahkan', 'success');
    } else {
      await daftarRuanganService.update(props.initialData.id, payload);
      displayNotification('Data ruangan berhasil diperbarui', 'success');
    }

    emit('close');
    resetForm();
  } catch (error: any) {
    console.error('Submit error:', error);
    const errMessage = error.response?.data?.message || 'Gagal menyimpan data ruangan';
    displayNotification(Array.isArray(errMessage) ? errMessage[0] : errMessage, 'error');
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Ruangan Baru' : 'Edit Data Ruangan'"
    :loading="loading || isLoading"
    :submit-label="mode === 'add' ? 'Tambahkan Ruangan' : 'Perbarui Perubahan'"
    @close="
      emit('close');
      resetForm();
    "
    :size="`max-w-md`"
    @cancel="
      emit('close');
      resetForm();
    "
    @submit="handleSubmit"
  >
    <div v-if="isLoading" class="flex justify-center items-center py-20">
      <LoadingSpinner label="Mengambil data terbaru..." />
    </div>

    <div v-else class="space-y-5">
      <InputText
        v-model="form.name"
        id="name"
        label="Nama Ruangan"
        placeholder="Masukkan nama ruangan"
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
