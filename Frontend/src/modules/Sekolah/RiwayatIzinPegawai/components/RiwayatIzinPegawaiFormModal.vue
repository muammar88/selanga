<script setup lang="ts">
import InputText from '@/components/Form/InputText.vue';
import SelectField from '@/components/Form/SelectField.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import Notification from '@/components/Modal/Notification.vue';
import PegawaiAvatar from '@/components/Pegawai/PegawaiAvatar.vue';
import { useNotification } from '@/composables/useNotification';
import { permitService } from '@/service/sekolah/permit';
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
  initialData: any | null;
  loading: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const errors = ref<Record<string, string>>({});
const pegawaiOptions = ref<{ id: number; name: string; photo?: string | null }[]>([
  { id: 0, name: '-- Pilih Pegawai --' },
]);

const typeOptions = [
  { id: 'cuti_hamil', name: 'Cuti Hamil' },
  { id: 'dinas_luar', name: 'Dinas Luar Kota' },
  { id: 'izin', name: 'Izin' },
  { id: 'sakit', name: 'Sakit' },
];

const defaultForm = () => ({
  pegawai_id: '',
  start_permit_date: '',
  end_permit_date: '',
  type: '',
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

// Watch untuk mereset form setiap kali modal dibuka / initialData berubah
watch(
  () => props.show,
  async (isShow) => {
    if (isShow) {
      isLoadingData.value = true;
      try {
        const response = await permitService.getData();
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

const validateForm = () => {
  let isValid = true;
  errors.value = {};

  if (form.value.pegawai_id === '' || form.value.pegawai_id === '0') {
    errors.value.pegawai_id = 'Pegawai harus dipilih.';
    isValid = false;
  }
  if (form.value.start_permit_date.trim() === '') {
    errors.value.start_permit_date = 'Tanggal mulai izin tidak boleh kosong.';
    isValid = false;
  }
  if (form.value.end_permit_date.trim() === '') {
    errors.value.end_permit_date = 'Tanggal selesai izin tidak boleh kosong.';
    isValid = false;
  }
  if (
    form.value.start_permit_date.trim() !== '' &&
    form.value.end_permit_date.trim() !== '' &&
    form.value.start_permit_date > form.value.end_permit_date
  ) {
    errors.value.start_permit_date = 'Tanggal mulai izin tidak boleh setelah tanggal selesai izin.';
    isValid = false;
  }
  if (form.value.type === '') {
    errors.value.type = 'Jenis izin harus dipilih.';
    isValid = false;
  } else {
    const validTypes = typeOptions.map((option) => option.id);
    if (!validTypes.includes(form.value.type)) {
      errors.value.type = 'Jenis izin tidak valid.';
      isValid = false;
    }
  }

  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  // const payload = {
  //   name: form.value.name,
  // };

  try {
    // if (props.mode === 'add') {
    await permitService.create({
      pegawai_id: Number(form.value.pegawai_id),
      start_permit_date: form.value.start_permit_date,
      end_permit_date: form.value.end_permit_date,
      type: form.value.type,
    });
    displayNotification('Izin baru berhasil diajukan', 'success');
    emit('close');
    resetForm();
  } catch (error) {
    console.error('Submit error:', error);
    const message = (error as { response?: { data?: { message?: unknown } } })?.response?.data
      ?.message;
    const errorMessage = Array.isArray(message)
      ? message[0]
      : typeof message === 'string'
        ? message
        : 'Gagal menyimpan izin. Silakan coba lagi.';
    displayNotification(errorMessage, 'error');
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="'Ajukan Izin Baru'"
    :size="`max-w-md`"
    :loading="loading || isLoadingData"
    :submit-label="'Ajukan Izin Baru'"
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
        <!-- Tanggal Mulai Izin -->
        <InputText
          id="start_permit_date"
          v-model="form.start_permit_date"
          type="date"
          label="Tanggal Mulai Izin"
          :error="errors?.start_permit_date"
          required
        />
        <!-- Tanggal Selesai Izin -->
        <InputText
          id="end_permit_date"
          v-model="form.end_permit_date"
          type="date"
          label="Tanggal Selesai Izin"
          :error="errors?.end_permit_date"
          required
        />
        <!-- Jenis Izin -->
        <SelectField
          v-model="form.type"
          id="type"
          label="Jenis Izin"
          placeholder="Pilih Jenis Izin"
          :options="typeOptions"
          :error="errors?.type"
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
