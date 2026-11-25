<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';
import { useNotification } from '@/composables/useNotification';
import { daftarKelasService } from '@/service/sekolah/daftar_kelas';
import { daftarJurusanService } from '@/service/sekolah/daftar_jurusan';
import InputText from '@/components/Form/InputText.vue';
import SelectField from '@/components/Form/SelectField.vue';
import LoadingSpinner from '@/components/Loading/LoadingSpinner.vue';
import BaseFormModal from '@/components/Modal/SchoolForm.vue';
import Notification from '@/components/Modal/Notification.vue';

type Kelas = {
  id: number;
  stream_id: number;
  level: number;
  name: string;
};

const props = defineProps<{
  show: boolean;
  mode: 'add' | 'edit';
  initialData: Kelas | null;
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
const streams = ref<{ id: number; name: string }[]>([]);

const defaultForm = () => ({
  stream_id: '',
  level: '',
  name: '',
});

const form = ref(defaultForm());

const resetForm = () => {
  form.value = defaultForm();
  errors.value = {};
};

const fetchStreams = async () => {
  try {
    const response = await daftarJurusanService.getDropdown();
    streams.value = response.data.map((item: any) => ({
      id: String(item.id), // ⬅️ UBAH JADI STRING
      name: item.name,
    }));
  } catch (error) {
    console.error('Gagal mengambil data jurusan:', error);
  }
};

const loadFormData = async () => {
  if (props.mode === 'edit' && props.initialData) {
    isLoading.value = true;
    await fetchStreams();

    try {
      const response = await daftarKelasService.getById(props.initialData.id);
      const data = response.data;
      form.value = {
        stream_id: String(data.stream_id),
        level: data.level ? String(data.level) : '',
        name: data.name || '',
      };
    } catch (error) {
      console.error('Gagal mengambil detail kelas:', error);
      form.value = {
        stream_id: String(props.initialData.stream_id),
        level: props.initialData.level ? String(props.initialData.level) : '',
        name: props.initialData.name || '',
      };
    } finally {
      isLoading.value = false;
    }
  } else {
    resetForm(); // ⬅️ jadi ''
    await fetchStreams();
  }
};

watch(
  () => props.show,
  async (isShow) => {
    if (isShow) {
      await loadFormData();
    } else {
      resetForm();
    }
  },
);

const validateForm = () => {
  let isValid = true;
  errors.value = {};

  if (!form.value.stream_id) {
    errors.value.stream_id = 'Jurusan harus dipilih.';
    isValid = false;
  }

  if (!form.value.level) {
    errors.value.level = 'Level harus diisi.';
    isValid = false;
  }

  if (!form.value.name.trim()) {
    errors.value.name = 'Nama kelas tidak boleh kosong.';
    isValid = false;
  }
  return isValid;
};

const handleSubmit = async () => {
  if (!validateForm()) return;

  const payload = {
    ...form.value,
    stream_id: Number(form.value.stream_id),
    level: Number(form.value.level),
  };

  isLoading.value = true;
  try {
    if (props.mode === 'add') {
      await daftarKelasService.create(payload);
      displayNotification('Kelas baru berhasil ditambahkan', 'success');
    } else {
      await daftarKelasService.update(props.initialData!.id, payload);
      displayNotification('Data kelas berhasil diperbarui', 'success');
    }

    emit('close');
  } catch (error: any) {
    console.error('Submit error:', error);
    const errMessage = error.response?.data?.message || 'Gagal menyimpan data kelas';

    displayNotification(Array.isArray(errMessage) ? errMessage[0] : errMessage, 'error');
  } finally {
    isLoading.value = false;
  }
};
</script>

<template>
  <BaseFormModal
    :show="show"
    :title="mode === 'add' ? 'Tambah Kelas Baru' : 'Edit Data Kelas'"
    :loading="loading || isLoading"
    :submit-label="mode === 'add' ? 'Tambahkan Kelas' : 'Perbarui Perubahan'"
    @close="emit('close')"
    @cancel="emit('close')"
    :size="`max-w-md`"
    @submit="handleSubmit"
  >
    <div v-if="isLoading" class="flex justify-center items-center py-20">
      <LoadingSpinner label="Mengambil data terbaru..." />
    </div>

    <div v-else class="space-y-5">
      <SelectField
        v-model="form.stream_id"
        id="stream_id"
        label="Jurusan"
        placeholder="Pilih Jurusan"
        :options="streams"
        required
        :errorMessage="errors?.stream_id"
      />
      <InputText
        v-model="form.level"
        id="level"
        label="Level"
        type="number"
        placeholder="Contoh: 10"
        required
        :errorMessage="errors?.level"
      />
      <InputText
        v-model="form.name"
        id="name"
        label="Nama Kelas"
        placeholder="Contoh: X IPA 1"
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
