<script setup lang="ts">
import InputText from '@/components/Form/InputText.vue';
import TextArea from '@/components/Form/TextArea.vue';
import InputDateTimes from '@/components/Form/InputDateTimes.vue';
import InputCheckbox from '@/components/Form/InputCheckbox.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/Form.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import { ref, watch } from 'vue';
import { agendaSekolahService } from '@/service/sekolah/agenda_sekolah';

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
  title: '',
  description: '',
  location: '',
  start_date: '',
  end_date: '',
  is_all_day: false,
});

const form = ref(defaultForm());
const isLoadingData = ref(false);

const resetForm = () => {
  form.value = defaultForm();
  errors.value = {};
};

const formatToDateTimeLocal = (dateString: string) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
};

watch(
  () => props.show,
  async (isShow) => {
    if (isShow) {
      if (props.mode === 'edit' && props.initialData) {
        form.value = {
          title: props.initialData.title ?? '',
          description: props.initialData.description ?? '',
          location: props.initialData.location ?? '',
          start_date: formatToDateTimeLocal(props.initialData.start_date),
          end_date: formatToDateTimeLocal(props.initialData.end_date),
          is_all_day: props.initialData.is_all_day ?? false,
        };
      } else {
        resetForm();
      }
    }
  },
);

const validateForm = () => {
  let isValid = true;
  errors.value = {};

  if (form.value.title.trim() === '') {
    errors.value.title = 'Judul agenda tidak boleh kosong.';
    isValid = false;
  }

  if (form.value.start_date === '') {
    errors.value.start_date = 'Tanggal mulai tidak boleh kosong.';
    isValid = false;
  }

  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  const payload = {
    title: form.value.title,
    description: form.value.description,
    location: form.value.location,
    start_date: new Date(form.value.start_date).toISOString(),
    end_date: form.value.end_date ? new Date(form.value.end_date).toISOString() : null,
    is_all_day: form.value.is_all_day,
  };

  try {
    if (props.mode === 'add') {
      await agendaSekolahService.create(payload);
      displayNotification('Agenda baru berhasil ditambahkan', 'success');
    } else {
      await agendaSekolahService.update(props.initialData.id, payload);
      displayNotification('Agenda berhasil diperbarui', 'success');
    }
    emit('close');
    resetForm();
  } catch (error) {
    console.error('Submit error:', error);
    displayNotification('Gagal menyimpan data agenda', 'error');
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Agenda Baru' : 'Edit Agenda'"
    :size="`max-w-md`"
    :loading="loading || isLoadingData"
    :submit-label="mode === 'add' ? 'Tambah Agenda Baru' : 'Perbaharui Agenda'"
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
          v-model="form.title"
          id="agenda-title"
          label="Judul Agenda"
          placeholder="Masukkan judul agenda"
          required
          :errorMessage="errors?.title"
        />
        <InputText
          v-model="form.location"
          id="agenda-location"
          label="Lokasi"
          placeholder="Masukkan lokasi (opsional)"
          :errorMessage="errors?.location"
        />
        <TextArea
          v-model="form.description"
          id="agenda-description"
          label="Deskripsi"
          placeholder="Masukkan deskripsi agenda"
          :errorMessage="errors?.description"
        />
        <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
          <InputDateTimes
            v-model="form.start_date"
            id="agenda-start-date"
            label="Waktu Mulai"
            required
            :error="errors?.start_date"
          />
          <InputDateTimes
            v-model="form.end_date"
            id="agenda-end-date"
            label="Waktu Selesai"
            :error="errors?.end_date"
          />
        </div>
        <InputCheckbox
          v-model="form.is_all_day"
          id="agenda-all-day"
          label="Sepanjang Hari"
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
