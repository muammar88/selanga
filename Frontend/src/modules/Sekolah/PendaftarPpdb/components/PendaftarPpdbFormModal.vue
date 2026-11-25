<script setup lang="ts">
import InputText from '@/components/Form/InputText.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import Notification from '@/components/Modal/Notification.vue';
import { useNotification } from '@/composables/useNotification';
import { pendaftarPpdbService } from '@/service/sekolah/pendaftar_ppdb';
import { ppdbService } from '@/service/sekolah/ppdb';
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

const uuid = localStorage.getItem('uuid') || '';
const errors = ref<Record<string, string>>({});

const defaultForm = () => ({
  name: '',
  nem: '',
  ppdb_id: '',
});

const ppdbList = ref<any[]>([]);
const fetchPpdbList = async () => {
  try {
    const response = await ppdbService.getAll('', 100, 1);
    ppdbList.value = response.data.list;
  } catch (error) {
    console.error('Gagal mengambil daftar PPDB:', error);
  }
};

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
      fetchPpdbList();
      if (props.mode === 'edit' && props.initialData) {
        isLoadingData.value = true;
        try {
          const response = await pendaftarPpdbService.getById(props.initialData.id.toString());
          const data = response.data;

          form.value = {
            name: data.name ?? '',
            nem: data.nem ?? '',
            ppdb_id: data.ppdb_id?.toString() ?? '',
          };
        } catch (error) {
          // Fallback ke initialData
          form.value = {
            name: props.initialData.name || '',
            nem: props.initialData.nem || '',
            ppdb_id: props.initialData.ppdb_id?.toString() || '',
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

  if (form.value.name.trim() === '') {
    errors.value.name = 'Nama pendaftar ppdb tidak boleh kosong.';
    isValid = false;
  }
  if (!form.value.ppdb_id) {
    errors.value.ppdb_id = 'Sesi PPDB harus dipilih.';
    isValid = false;
  }

  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  const payload = {
    name: form.value.name,
    nem: form.value.nem || undefined,
    ppdb_id: parseInt(form.value.ppdb_id),
  };

  try {
    if (props.mode === 'add') {
      await pendaftarPpdbService.create(payload);
      displayNotification('Pendaftar PPDB baru berhasil ditambahkan', 'success');
    } else {
      await pendaftarPpdbService.update(props.initialData.id.toString(), payload);
      displayNotification('Data pendaftar PPDB berhasil diperbarui', 'success');
    }
  } catch (error) {
    console.error('Submit error:', error);
    displayNotification('Gagal menyimpan data pendaftar PPDB', 'error');
  } finally {
    emit('close');
    resetForm();
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Pendaftar PPDB Baru' : 'Edit Pendaftar PPDB'"
    :size="`max-w-md`"
    :loading="loading || isLoadingData"
    :submit-label="mode === 'add' ? 'Tambah Pendaftar PPDB' : 'Perbaharui Pendaftar PPDB'"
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
          id="pendaftar-ppdb-name"
          label="Nama Pendaftar PPDB"
          placeholder="Masukkan nama pendaftar ppdb"
          required
          :errorMessage="errors?.name"
        />
        
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">
            Sesi PPDB <span class="text-red-500">*</span>
          </label>
          <select
            v-model="form.ppdb_id"
            class="w-full px-3 py-2 bg-white border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
          >
            <option value="" disabled>Pilih Sesi PPDB</option>
            <option v-for="ppdb in ppdbList" :key="ppdb.id" :value="ppdb.id">
              {{ ppdb.name }}
            </option>
          </select>
          <p v-if="errors?.ppdb_id" class="mt-1 text-sm text-red-600">{{ errors.ppdb_id }}</p>
        </div>
        <InputText
          v-model="form.nem"
          id="pendaftar-ppdb-nem"
          label="NEM"
          placeholder="Masukkan NEM pendaftar ppdb"
          :errorMessage="errors?.nem"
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
