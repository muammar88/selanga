<script setup lang="ts">
import InputText from '@/components/Form/InputText.vue';
import SelectField from '@/components/Form/SelectField.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/Form.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import { orangTuaWaliService } from '@/service/sekolah/orang_tua_wali';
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
  telegram: '',
  gender: '',
});

const form = ref(defaultForm());
const isLoadingData = ref(false);

const genderOptions = [
  { id: 'laki_laki', name: 'Laki-laki' },
  { id: 'perempuan', name: 'Perempuan' },
];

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
          const response = await orangTuaWaliService.getById(props.initialData.id.toString());
          const data = response.data;

          form.value = {
            name: data.name ?? '',
            telegram: data.telegram ?? '',
            gender: data.gender ?? '',
          };
        } catch (error) {
          // Fallback ke initialData
          form.value = {
            name: props.initialData.name || '',
            telegram: props.initialData.telegram || '',
            gender: props.initialData.gender || '',
          };
        } finally {
          isLoadingData.value = false;
        }
      } else {
        // Mode Add - reset form
        resetForm();
      }
    }
  },
);

const validateForm = () => {
  let isValid = true;
  errors.value = {};

  if (!form.value.name.trim()) {
    errors.value.name = 'Nama orang tua / wali tidak boleh kosong.';
    isValid = false;
  }

  if (!form.value.gender) {
    errors.value.gender = 'Jenis kelamin tidak boleh kosong.';
    isValid = false;
  }

  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  const payload = {
    name: form.value.name,
    telegram: form.value.telegram,
    gender: form.value.gender,
  };

  try {
    if (props.mode === 'add') {
      await orangTuaWaliService.create(payload);
      displayNotification('Data orang tua / wali baru berhasil ditambahkan', 'success');
    } else {
      await orangTuaWaliService.update(props.initialData.id.toString(), payload);
      displayNotification('Data orang tua / wali berhasil diperbarui', 'success');
    }
    
    // Tunggu sebentar agar user bisa melihat notifikasi atau langsung tutup?
    // Biasanya di aplikasi ini langsung tutup dan refresh data di parent component
    setTimeout(() => {
      emit('close');
      resetForm();
    }, 500);
    
  } catch (error) {
    console.error('Submit error:', error);
    displayNotification('Gagal menyimpan data orang tua / wali', 'error');
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Orang Tua / Wali Baru' : 'Edit Orang Tua / Wali'"
    :size="`max-w-md`"
    :loading="loading || isLoadingData"
    :submit-label="mode === 'add' ? 'Tambah Data' : 'Perbaharui Data'"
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
          id="parent-name"
          label="Nama Lengkap"
          placeholder="Masukkan nama lengkap orang tua / wali"
          required
          :errorMessage="errors?.name"
        />
        
        <SelectField
          v-model="form.gender"
          id="parent-gender"
          label="Jenis Kelamin"
          placeholder="Pilih jenis kelamin"
          :options="genderOptions"
          required
          :error="errors?.gender"
        />

        <InputText
          v-model="form.telegram"
          id="parent-telegram"
          label="Username Telegram"
          placeholder="Masukkan username telegram (opsional)"
          :errorMessage="errors?.telegram"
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
