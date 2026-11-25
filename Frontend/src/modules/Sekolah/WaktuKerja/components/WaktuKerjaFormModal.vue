<script setup lang="ts">
import InputText from '@/components/Form/InputText.vue';
import SelectField from '@/components/Form/SelectField.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import { waktuKerjaService } from '@/service/sekolah/waktu_kerja';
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
  work_day_id: '',
  scheduled_start_time: '08:00',
  late_tolerance_minutes: 0,
  start_check_in: '08:00',
  end_check_in: '13:30',
  start_check_out: '10:30',
  end_check_out: '16:30',
});

const form = ref(defaultForm());
const hariOptions = ref([]);
const isLoading = ref(false);

const resetForm = () => {
  form.value = defaultForm();
  errors.value = {};
};

const fetchOptionsData = async () => {
  try {
    isLoading.value = true;
    const response = await waktuKerjaService.getHariOptions();
    hariOptions.value = response.data;
  } catch (error) {
    console.error('Gagal mengambil data hari kerja:', error);
  } finally {
    isLoading.value = false;
  }
};

const loadFormData = async () => {
  if (props.mode === 'edit' && props.initialData) {
    isLoading.value = true;
    try {
      const response = await waktuKerjaService.getById(props.initialData.id);
      const data = response.data;
      form.value = {
        work_day_id: data.work_day_id,
        scheduled_start_time: data.scheduled_start_time || '',
        late_tolerance_minutes: data.late_tolerance_minutes ?? 0,
        start_check_in: data.start_check_in || '',
        end_check_in: data.end_check_in || '',
        start_check_out: data.start_check_out || '',
        end_check_out: data.end_check_out || '',
      };
    } catch (error: any) {
      console.error('Gagal mengambil detail:', error);
      // fallback
      form.value = {
        work_day_id: props.initialData.work_day_id,
        scheduled_start_time: props.initialData.scheduled_start_time || '',
        late_tolerance_minutes: props.initialData.late_tolerance_minutes ?? 0,
        start_check_in: props.initialData.start_check_in,
        end_check_in: props.initialData.end_check_in,
        start_check_out: props.initialData.start_check_out,
        end_check_out: props.initialData.end_check_out,
      };
    } finally {
      isLoading.value = false;
    }
  } else if (props.mode === 'add' && props.initialData?.work_day_id) {
    // Handle activation of a specific day
    resetForm();
    form.value.work_day_id = props.initialData.work_day_id;
  } else {
    resetForm();
  }
};

watch(
  () => props.show,
  async (isShow) => {
    if (isShow) {
      await fetchOptionsData();
      await loadFormData();
    }
  },
);

const validateForm = () => {
  let isValid = true;
  errors.value = {};

  if (!form.value.work_day_id) {
    errors.value.work_day_id = 'Pilih hari kerja.';
    isValid = false;
  }
  if (!form.value.scheduled_start_time) {
    errors.value.scheduled_start_time = 'Jam masuk wajib tidak boleh kosong.';
    isValid = false;
  }
  const tolerance = Number(form.value.late_tolerance_minutes);
  if (!Number.isInteger(tolerance) || tolerance < 0) {
    errors.value.late_tolerance_minutes = 'Toleransi harus bilangan bulat minimal 0 menit.';
    isValid = false;
  }
  if (!form.value.start_check_in) {
    errors.value.start_check_in = 'Batas awal masuk tidak boleh kosong.';
    isValid = false;
  }
  if (!form.value.end_check_in) {
    errors.value.end_check_in = 'Batas akhir masuk tidak boleh kosong.';
    isValid = false;
  }
  if (!form.value.start_check_out) {
    errors.value.start_check_out = 'Batas awal pulang tidak boleh kosong.';
    isValid = false;
  }
  if (!form.value.end_check_out) {
    errors.value.end_check_out = 'Batas akhir pulang tidak boleh kosong.';
    isValid = false;
  }

  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  const payload = {
    work_day_id: Number(form.value.work_day_id),
    scheduled_start_time: form.value.scheduled_start_time,
    late_tolerance_minutes: Number(form.value.late_tolerance_minutes),
    start_check_in: form.value.start_check_in,
    end_check_in: form.value.end_check_in,
    start_check_out: form.value.start_check_out,
    end_check_out: form.value.end_check_out,
  };

  try {
    if (props.mode === 'add') {
      await waktuKerjaService.create(payload);
      displayNotification('Waktu kerja berhasil diaktifkan', 'success');
    } else {
      await waktuKerjaService.update(props.initialData.id, payload);
      displayNotification('Waktu kerja berhasil diperbarui', 'success');
    }
    emit('close');
    resetForm();
  } catch (error: any) {
    const errMessage = error.response?.data?.message || 'Gagal menyimpan data waktu kerja';
    displayNotification(Array.isArray(errMessage) ? errMessage[0] : errMessage, 'error');
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Aktifkan Waktu Kerja' : 'Edit Waktu Kerja'"
    :loading="loading || isLoading"
    :submit-label="mode === 'add' ? 'Aktifkan' : 'Simpan Perubahan'"
    @close="emit('close')"
    @cancel="emit('close')"
    @submit="handleSubmit"
  >
    <div v-if="isLoading" class="flex justify-center items-center py-20">
      <LoadingSpinner label="Memuat data..." />
    </div>

    <div v-else class="space-y-6">
      <div class="grid grid-cols-1 gap-5">
        <SelectField
          v-model="form.work_day_id"
          id="work_day_id"
          label="Hari Kerja"
          placeholder="Pilih Hari"
          :options="hariOptions"
          :error="errors?.work_day_id"
          :disabled="mode === 'edit' || (mode === 'add' && !!initialData?.work_day_id)"
          required
        />
      </div>

      <div
        class="grid grid-cols-1 md:grid-cols-2 gap-5 p-4 bg-emerald-50/50 rounded-xl border border-emerald-100"
      >
        <div class="col-span-full mb-1">
          <h4 class="text-sm font-bold text-emerald-900 flex items-center gap-2">
            <span class="w-2 h-2 bg-emerald-500 rounded-full"></span>
            Dasar Evaluasi Keterlambatan
          </h4>
          <p class="text-xs text-emerald-700 mt-1">
            Jam masuk wajib dan toleransi ini dipakai untuk menentukan status tepat waktu atau
            terlambat.
          </p>
        </div>
        <InputText
          v-model="form.scheduled_start_time"
          id="scheduled_start_time"
          label="Jam Masuk Wajib"
          type="time"
          required
          :error="errors?.scheduled_start_time"
        />
        <InputText
          v-model="form.late_tolerance_minutes"
          id="late_tolerance_minutes"
          label="Toleransi Keterlambatan (menit)"
          type="number"
          min="0"
          step="1"
          required
          :error="errors?.late_tolerance_minutes"
        />
      </div>

      <div
        class="grid grid-cols-1 md:grid-cols-2 gap-5 p-4 bg-blue-50/50 rounded-xl border border-blue-100"
      >
        <div class="col-span-full mb-1">
          <h4 class="text-sm font-bold text-blue-900 flex items-center gap-2">
            <span class="w-2 h-2 bg-blue-500 rounded-full"></span>
            Window Waktu Masuk (Check-in)
          </h4>
        </div>
        <InputText
          v-model="form.start_check_in"
          id="start_check_in"
          label="Batas Awal Masuk"
          type="time"
          required
          :error="errors?.start_check_in"
        />
        <InputText
          v-model="form.end_check_in"
          id="end_check_in"
          label="Batas Akhir Jendela Check-in"
          type="time"
          required
          :error="errors?.end_check_in"
        />
      </div>

      <div
        class="grid grid-cols-1 md:grid-cols-2 gap-5 p-4 bg-orange-50/50 rounded-xl border border-orange-100"
      >
        <div class="col-span-full mb-1">
          <h4 class="text-sm font-bold text-orange-900 flex items-center gap-2">
            <span class="w-2 h-2 bg-orange-500 rounded-full"></span>
            Window Waktu Pulang (Check-out)
          </h4>
        </div>
        <InputText
          v-model="form.start_check_out"
          id="start_check_out"
          label="Batas Awal Pulang"
          type="time"
          required
          :error="errors?.start_check_out"
        />
        <InputText
          v-model="form.end_check_out"
          id="end_check_out"
          label="Batas Akhir Pulang"
          type="time"
          required
          :error="errors?.end_check_out"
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
