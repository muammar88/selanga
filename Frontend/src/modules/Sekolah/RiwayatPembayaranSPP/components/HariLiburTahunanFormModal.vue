<script setup lang="ts">
import InputText from '@/components/Form/InputText.vue';
import SelectFieldCustom from '@/components/Form/SelectFieldCustom.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import { hariLiburTahunanService } from '@/service/sekolah/hari_libur_tahunan';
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

const defaultForm = () => ({
  day: '' as number | '',
  month: '' as number | '',
  desc: '',
});

const form = ref(defaultForm());
const isLoading = ref(false);

const resetForm = () => {
  form.value = defaultForm();
  errors.value = {};
};

const monthOptions = [
  { id: 1, name: 'Januari' },
  { id: 2, name: 'Februari' },
  { id: 3, name: 'Maret' },
  { id: 4, name: 'April' },
  { id: 5, name: 'Mei' },
  { id: 6, name: 'Juni' },
  { id: 7, name: 'Juli' },
  { id: 8, name: 'Agustus' },
  { id: 9, name: 'September' },
  { id: 10, name: 'Oktober' },
  { id: 11, name: 'November' },
  { id: 12, name: 'Desember' },
];

const dayOptions = computed(() => {
  if (!form.value.month) return [];
  const m = Number(form.value.month);
  let maxDays = 31;
  if (m === 2) {
    maxDays = 29; // Maksimal 29 untuk hari libur berulang tahunan (kabisat allowed)
  } else if ([4, 6, 9, 11].includes(m)) {
    maxDays = 30;
  }
  return Array.from({ length: maxDays }, (_, i) => ({
    id: i + 1,
    name: (i + 1).toString(),
  }));
});

// Reset day if month changes and day becomes out of bounds
watch(
  () => form.value.month,
  (newMonth, oldMonth) => {
    if (newMonth && oldMonth && form.value.day) {
      if (typeof form.value.day === 'number') {
        const m = Number(newMonth);
        let maxDays = 31;
        if (m === 2) maxDays = 29;
        else if ([4, 6, 9, 11].includes(m)) maxDays = 30;

        if (form.value.day > maxDays) {
          form.value.day = '';
        }
      }
    }
  },
);

const loadFormData = async () => {
  if (props.mode === 'edit' && props.initialData) {
    isLoading.value = true;
    try {
      const response = await hariLiburTahunanService.getById(props.initialData.id);
      const data = response.data;
      form.value = {
        day: data.day || '',
        month: data.month || '',
        desc: data.desc || '',
      };
    } catch (error: any) {
      console.error('Gagal mengambil detail:', error);
      // fallback
      form.value = {
        day: props.initialData.day || '',
        month: props.initialData.month || '',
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

  if (!form.value.month) {
    errors.value.month = 'Bulan libur tidak boleh kosong.';
    isValid = false;
  }
  if (!form.value.day) {
    errors.value.day = 'Tanggal libur tidak boleh kosong.';
    isValid = false;
  }

  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  const payload = {
    day: Number(form.value.day),
    month: Number(form.value.month),
    desc: form.value.desc,
  };

  try {
    if (props.mode === 'add') {
      await hariLiburTahunanService.create(payload);
      displayNotification('Data hari libur tahunan berhasil ditambahkan', 'success');
    } else {
      await hariLiburTahunanService.update(props.initialData.id, payload);
      displayNotification('Data hari libur tahunan berhasil diperbarui', 'success');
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
    :title="mode === 'add' ? 'Tambah Hari Libur Tahunan' : 'Edit Hari Libur Tahunan'"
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
        <div class="grid grid-cols-2 gap-4">
          <SelectFieldCustom
            id="month"
            v-model="form.month"
            label="Bulan Libur"
            :options="monthOptions"
            placeholder="Bulan"
            required
            :error="errors?.month"
          />

          <SelectFieldCustom
            id="day"
            v-model="form.day"
            label="Tanggal Libur"
            :options="dayOptions"
            :disabled="!form.month"
            placeholder="Tanggal"
            required
            :error="errors?.day"
          />
        </div>

        <InputText
          v-model="form.desc"
          id="desc"
          label="Deskripsi / Keterangan"
          placeholder="Masukkan deskripsi contoh: Tahun Baru"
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
