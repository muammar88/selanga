<script setup lang="ts">
import InputText from '@/components/Form/InputText.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import { hariLiburService } from '@/service/sekolah/hari_libur';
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

const errors = ref<Record<string, string>>({});

const defaultForm = () => ({
  holiday: '',
  desc: '',
});

const form = ref(defaultForm());
const isLoading = ref(false);

const resetForm = () => {
  form.value = defaultForm();
  errors.value = {};
};

const loadFormData = async () => {
  if (props.mode === 'edit' && props.initialData) {
    isLoading.value = true;
    try {
      const response = await hariLiburService.getById(props.initialData.id);
      const data = response.data;
      form.value = {
        holiday: data.holiday || '',
        desc: data.desc || '',
      };
    } catch (error: any) {
      console.error('Gagal mengambil detail:', error);
      // fallback
      form.value = {
        holiday: props.initialData.holiday || '',
        desc: props.initialData.desc || '',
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

  if (!form.value.holiday) {
    errors.value.holiday = 'Tanggal libur tidak boleh kosong.';
    isValid = false;
  }

  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  const payload = {
    holiday: form.value.holiday,
    desc: form.value.desc,
  };

  try {
    if (props.mode === 'add') {
      await hariLiburService.create(payload);
      displayNotification('Data hari libur berhasil ditambahkan', 'success');
    } else {
      await hariLiburService.update(props.initialData.id, payload);
      displayNotification('Data hari libur berhasil diperbarui', 'success');
    }
    emit('close');
    resetForm();
  } catch (error: any) {
    const errMessage = error.response?.data?.message || 'Gagal menyimpan data hari libur';
    displayNotification(Array.isArray(errMessage) ? errMessage[0] : errMessage, 'error');
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Hari Libur' : 'Edit Hari Libur'"
    :size="`max-w-md`"
    :loading="loading || isLoading"
    :submit-label="mode === 'add' ? 'Tambah' : 'Simpan Perubahan'"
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
    <div v-if="isLoading" class="flex justify-center items-center py-20">
      <LoadingSpinner label="Memuat data..." />
    </div>

    <div v-else class="space-y-5">
      <div class="grid grid-cols-1 gap-5">
        <InputText
          v-model="form.holiday"
          id="holiday"
          label="Tanggal Libur"
          type="date"
          required
          :error="errors?.holiday"
        />

        <InputText
          v-model="form.desc"
          id="desc"
          label="Deskripsi / Keterangan"
          placeholder="Masukkan deskripsi contoh: Idul Fitri"
          :error="errors?.desc"
        />
      </div>
    </div>
  </BaseFormModal>

  <Notification
    :show-notification="showNotification"
    :notification-type="notificationType"
    :notification-message-html="notificationMessage"
    @close="hideNotification"
  />
</template>
