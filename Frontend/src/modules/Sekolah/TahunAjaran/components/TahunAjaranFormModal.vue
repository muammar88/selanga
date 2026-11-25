<script setup lang="ts">
import InputDate from '@/components/Form/InputDate.vue';
import InputCheckbox from '@/components/Form/InputCheckbox.vue';
import InputText from '@/components/Form/InputText.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import { tahunAjaranService } from '@/service/sekolah/tahun_ajaran';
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
  name: '',
  start_date: '',
  end_date: '',
  active: true,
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
          const response = await tahunAjaranService.getById(props.initialData.id.toString());
          const data = response.data;

          form.value = {
            name: data.name ?? '',
            start_date: data.start_date ?? '',
            end_date: data.end_date ?? '',
            active: data.active ?? props.initialData.active ?? false,
          };
        } catch (error) {
          // Fallback ke initialData
          form.value = {
            name: props.initialData.name || '',
            start_date: props.initialData.start_date || '',
            end_date: props.initialData.end_date || '',
            active: props.initialData.active ?? false,
          };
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
    errors.value.name = 'Nama tahun ajaran tidak boleh kosong.';
    isValid = false;
  }

  if (form.value.start_date.trim() === '') {
    errors.value.start_date = 'Tanggal mulai tidak boleh kosong.';
    isValid = false;
  }

  if (form.value.end_date.trim() === '') {
    errors.value.end_date = 'Tanggal akhir tidak boleh kosong.';
    isValid = false;
  }

  if (
    form.value.start_date &&
    form.value.end_date &&
    new Date(form.value.end_date) < new Date(form.value.start_date)
  ) {
    errors.value.end_date = 'Tanggal akhir tidak boleh mendahului tanggal mulai.';
    isValid = false;
  }

  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  const payload = {
    name: form.value.name,
    start_date: form.value.start_date,
    end_date: form.value.end_date,
    active: form.value.active,
  };

  isLoadingData.value = true;
  try {
    if (props.mode === 'add') {
      await tahunAjaranService.create(payload);
      displayNotification('Tahun ajaran baru berhasil ditambahkan', 'success');
    } else {
      await tahunAjaranService.update(props.initialData.id.toString(), payload);
      displayNotification('Data tahun ajaran berhasil diperbarui', 'success');
    }
    emit('close');
    resetForm();
  } catch (error: any) {
    console.error('Submit error:', error);
    let errorMessage = 'Gagal menyimpan data tahun ajaran';
    if (error.response?.data?.message && typeof error.response.data.message === 'string') {
      errorMessage = error.response.data.message;
    } else if (Array.isArray(error.response?.data?.message)) {
      errorMessage = error.response.data.message[0];
    }
    displayNotification(errorMessage, 'error');
  } finally {
    isLoadingData.value = false;
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Tahun Ajaran Baru' : 'Edit Tahun Ajaran'"
    :size="`max-w-md`"
    :loading="loading || isLoadingData"
    :submit-label="mode === 'add' ? 'Tambah Tahun Ajaran' : 'Perbaharui Tahun Ajaran'"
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
          id="tahun-ajaran-name"
          label="Nama Tahun Ajaran"
          placeholder="Masukkan nama tahun ajaran"
          required
          :errorMessage="errors?.name"
        />

        <InputDate
          v-model="form.start_date"
          id="tahun-ajaran-start-date"
          label="Tanggal Mulai"
          placeholder="Pilih tanggal mulai"
          required
          :errorMessage="errors?.start_date"
        />

        <InputDate
          v-model="form.end_date"
          id="tahun-ajaran-end-date"
          label="Tanggal Akhir"
          placeholder="Pilih tanggal akhir"
          required
          :errorMessage="errors?.end_date"
        />

        <div>
          <InputCheckbox
            v-model="form.active"
            id="tahun-ajaran-active"
            :label_status="false"
            text="Jadikan tahun ajaran aktif/default"
            :disabled="isLoadingData"
          />
          <p class="mt-2 text-xs text-gray-500">
            Mengaktifkan tahun ini akan menonaktifkan tahun ajaran aktif lain di sekolah yang sama.
          </p>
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
