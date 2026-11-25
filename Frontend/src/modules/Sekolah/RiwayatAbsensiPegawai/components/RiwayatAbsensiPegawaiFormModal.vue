<script setup lang="ts">
import SelectField from '@/components/Form/SelectField.vue';
import InputText from '@/components/Form/InputText.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import Notification from '@/components/Modal/Notification.vue';
import PegawaiAvatar from '@/components/Pegawai/PegawaiAvatar.vue';
import { useNotification } from '@/composables/useNotification';
import { presensiService } from '@/service/sekolah/presensi';
import { computed, ref, watch } from 'vue';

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
  loading: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const errors = ref<Record<string, string>>({});
const pegawaiOptions = ref<{ id: number; name: string; photo?: string | null }[]>([
  { id: 0, name: '-- Pilih Pegawai --' },
]);

const defaultForm = () => ({
  pegawai_id: '',
  date_presensi: '',
  check_in_time: '',
  check_out_time: '',
});

const form = ref(defaultForm());
const selectedPegawai = computed(() =>
  pegawaiOptions.value.find((pegawai) => String(pegawai.id) === String(form.value.pegawai_id)),
);
const isLoadingData = ref(false);

const resetForm = () => {
  form.value = defaultForm();
  errors.value = {};
};

const validateForm = () => {
  let isValid = true;
  errors.value = {};

  if (form.value.pegawai_id === '' || form.value.pegawai_id === '0') {
    errors.value.pegawai_id = 'Pegawai harus dipilih.';
    isValid = false;
  }

  if (form.value.date_presensi === '') {
    errors.value.date_presensi = 'Tanggal absensi harus diisi.';
    isValid = false;
  }

  if (form.value.check_in_time === '') {
    errors.value.check_in_time = 'Waktu masuk harus diisi.';
    isValid = false;
  }

  if (form.value.check_out_time === '') {
    errors.value.check_out_time = 'Waktu keluar harus diisi.';
    isValid = false;
  } else {
    const checkIn = new Date(`1970-01-01T${form.value.check_in_time}:00`);
    const checkOut = new Date(`1970-01-01T${form.value.check_out_time}:00`);

    if (checkOut <= checkIn) {
      console.log('Waktu keluar harus lebih besar dari waktu masuk.');
      errors.value.check_out_time = 'Waktu keluar harus lebih besar dari waktu masuk.';
      isValid = false;
    } else {
      console.log('Validasi waktu berhasil.');
    }
  }

  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  const payload = {
    pegawai_id: form.value.pegawai_id,
    date_presensi: form.value.date_presensi,
    check_in_time: form.value.check_in_time,
    check_out_time: form.value.check_out_time,
  };

  try {
    await presensiService.create(payload);
    displayNotification('Presensi pegawai berhasil dilakukan.', 'success');
  } catch (error) {
    const requestError = error as {
      response?: { data?: { message?: string } };
    };
    console.error('Submit error:', error);
    displayNotification(
      requestError.response?.data?.message || 'Gagal menyimpan presensi.',
      'error',
    );
  } finally {
    emit('close');
    resetForm();
  }
};

watch(
  () => props.show,
  async (isShow) => {
    if (isShow) {
      isLoadingData.value = true;
      try {
        const response = await presensiService.getData();
        pegawaiOptions.value = response.data;
      } catch {
        // Fallback ke initialData
      } finally {
        isLoadingData.value = false;
      }
      resetForm();
    }
  },
);
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="'Input Absensi Pegawai'"
    :size="`max-w-md`"
    :loading="loading || isLoadingData"
    :submit-label="'Input Absensi'"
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
        <!-- Pegawai ID -->
        <SelectField
          v-model="form.pegawai_id"
          id="pegawai"
          label="Pegawai"
          placeholder="Pilih Pegawai"
          :options="pegawaiOptions"
          :error="errors?.pegawai_id"
          required
        />
        <div
          v-if="selectedPegawai?.id"
          class="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2"
        >
          <PegawaiAvatar :name="selectedPegawai.name" :photo="selectedPegawai.photo" :size="32" />
          <span class="text-xs font-medium text-gray-600">
            {{ selectedPegawai.name }}
          </span>
        </div>
        <!-- Tanggal Absensi -->
        <InputText
          v-model="form.date_presensi"
          type="date"
          label="Tanggal Absensi Pegawai"
          :error="errors?.date_presensi"
          required
        />
        <!-- Waktu Masuk  -->
        <InputText
          v-model="form.check_in_time"
          type="time"
          label="Waktu Masuk"
          :error="errors?.check_in_time"
          required
        />
        <!-- Waktu Keluar    -->
        <InputText
          v-model="form.check_out_time"
          type="time"
          label="Waktu Keluar"
          :error="errors?.check_out_time"
          required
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
